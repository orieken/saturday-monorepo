package main

import (
	"bytes"
	"os"
	"path/filepath"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/testsupport"
)

// captureStdout/Stderr let run()'s os.Stdout/os.Stderr-based printing be
// asserted on without forking a subprocess per case.
func captureStdout(t *testing.T) func() string {
	t.Helper()
	original := os.Stdout
	r, w, err := os.Pipe()
	require.NoError(t, err)
	os.Stdout = w
	return func() string {
		_ = w.Close()
		os.Stdout = original
		var buf bytes.Buffer
		_, _ = buf.ReadFrom(r)
		return buf.String()
	}
}

func captureStderr(t *testing.T) func() string {
	t.Helper()
	original := os.Stderr
	r, w, err := os.Pipe()
	require.NoError(t, err)
	os.Stderr = w
	return func() string {
		_ = w.Close()
		os.Stderr = original
		var buf bytes.Buffer
		_, _ = buf.ReadFrom(r)
		return buf.String()
	}
}

func withSaturdayHome(t *testing.T) string {
	t.Helper()
	dir := t.TempDir()
	t.Setenv("SATURDAY_HOME", dir)
	t.Setenv("PATH", t.TempDir()) // isolate from the real PATH's saturday-* binaries
	return dir
}

func TestRun_Version(t *testing.T) {
	withSaturdayHome(t)
	stop := captureStdout(t)

	code := run([]string{"version"})
	output := stop()

	assert.Equal(t, 0, code)
	assert.Contains(t, output, "saturday")
}

func TestRun_Doctor_IsTheSlice1Stub(t *testing.T) {
	withSaturdayHome(t)
	stop := captureStdout(t)

	code := run([]string{"doctor"})
	output := stop()

	assert.Equal(t, 2, code)
	assert.Contains(t, output, "doctor is not available yet")
}

func TestRun_Help_WithNoArgs(t *testing.T) {
	withSaturdayHome(t)
	stop := captureStdout(t)

	code := run(nil)
	output := stop()

	assert.Equal(t, 0, code)
	assert.Contains(t, output, "version")
}

func TestRun_PluginAddListRemove(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t) // must build before PATH is narrowed below
	withSaturdayHome(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":1,"name":"fake","version":"1.0.0","description":"a fake plugin"}`)

	stop := captureStdout(t)
	code := run([]string{"plugin", "add", fakePath})
	addOutput := stop()
	assert.Equal(t, 0, code)
	assert.Equal(t, "Added plugin fake 1.0.0\n", addOutput)

	stop = captureStdout(t)
	code = run([]string{"plugin", "list"})
	listOutput := stop()
	assert.Equal(t, 0, code)
	assert.Contains(t, listOutput, "fake")
	assert.Contains(t, listOutput, "1.0.0")

	code = run([]string{"fake"})
	assert.Equal(t, 0, code)

	stop = captureStdout(t)
	code = run([]string{"plugin", "remove", "fake"})
	removeOutput := stop()
	assert.Equal(t, 0, code)
	assert.Equal(t, "Removed plugin fake\n", removeOutput)

	stop = captureStdout(t)
	code = run([]string{"plugin", "list"})
	listOutput = stop()
	assert.Equal(t, 0, code)
	assert.NotContains(t, listOutput, "fake")
}

func TestRun_PluginRemove_ReportsANameThatIsNotRegistered(t *testing.T) {
	withSaturdayHome(t)

	stopOut := captureStdout(t)
	stopErr := captureStderr(t)
	code := run([]string{"plugin", "remove", "ghost"})
	errOutput := stopErr()
	output := stopOut()

	assert.Equal(t, 1, code)
	assert.Empty(t, output, "a failed remove must not print a confirmation")
	assert.Contains(t, errOutput, `plugin "ghost" is not registered`)
}

func TestRun_PluginAdd_RejectsAnInvalidHandshakeWithoutWriting(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t) // must build before PATH is narrowed below
	withSaturdayHome(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":2,"name":"fake"}`)

	stop := captureStderr(t)
	code := run([]string{"plugin", "add", fakePath})
	errOutput := stop()

	assert.Equal(t, 2, code)
	assert.NotEmpty(t, errOutput)
}

func TestRun_DispatchToAnUnknownNameExits2(t *testing.T) {
	withSaturdayHome(t)
	stop := captureStderr(t)

	code := run([]string{"nonexistent-plugin"})
	errOutput := stop()

	assert.Equal(t, 2, code)
	assert.Contains(t, errOutput, "nonexistent-plugin")
}

func TestRun_CorruptRegistryExits2AndNamesItsPath(t *testing.T) {
	home := withSaturdayHome(t)
	require.NoError(t, os.WriteFile(filepath.Join(home, "plugins.json"), []byte("{not json"), 0o600))
	stop := captureStderr(t)

	code := run([]string{"version"})
	errOutput := stop()

	assert.Equal(t, 2, code)
	assert.Contains(t, errOutput, "plugins.json")
}

// TestRun_PluginList_SanitizesEscapeSequencesFromAPathPluginEndToEnd is the
// end-to-end regression guard for the HIGH finding in security-report.md: a
// PATH-discovered plugin's __metadata response carries real control bytes
// (via the valid JSON escapes \u001b and \u0007) all the way through the
// real handshake, decode, and render path, not just render.PluginList in
// isolation (see internal/render/render_test.go's
// TestPluginList_HumanReadable_StripsControlCharactersFromPluginSuppliedFields
// for the unit-level counterpart).
func TestRun_PluginList_SanitizesEscapeSequencesFromAPathPluginEndToEnd(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t) // must build before PATH is narrowed below
	withSaturdayHome(t)
	pathDir := t.TempDir()
	pluginOnPath := filepath.Join(pathDir, "saturday-fake")
	data, err := os.ReadFile(fakePath)
	require.NoError(t, err)
	require.NoError(t, os.WriteFile(pluginOnPath, data, 0o755))
	t.Setenv("PATH", pathDir)
	t.Setenv("FAKE_METADATA_JSON",
		`{"schemaVersion":1,"name":"fake","version":"1.0.0\u001b[31m","description":"\u001b]52;c;ZXZpbA==\u0007maps dependencies"}`)

	stop := captureStdout(t)
	listCode := run([]string{"plugin", "list"})
	listOutput := stop()

	stop = captureStdout(t)
	helpCode := run([]string{"help"})
	helpOutput := stop()

	assert.Equal(t, 0, listCode)
	assert.Equal(t, 0, helpCode)
	for _, output := range []string{listOutput, helpOutput} {
		assert.NotContains(t, output, "\x1b[31m", "a raw CSI escape from plugin-supplied metadata must never reach the terminal")
		assert.NotContains(t, output, "\x1b]52;", "a raw OSC52 clipboard-write escape from plugin-supplied metadata must never reach the terminal")
		assert.Contains(t, output, "maps dependencies")
		assert.Contains(t, output, "1.0.0")
	}
}

func TestRun_WarnsOnceWhenAPluginSharesABuiltinName(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t) // must build before PATH is narrowed below
	withSaturdayHome(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":1,"name":"version","version":"1.0.0","description":"shadows a builtin"}`)
	stopOut := captureStdout(t)
	require.Equal(t, 0, run([]string{"plugin", "add", fakePath, "--force"}))
	stopOut()

	stopErr := captureStderr(t)
	stopOut = captureStdout(t)
	code := run([]string{"version"})
	errOutput := stopErr()
	stopOut()

	assert.Equal(t, 0, code)
	assert.Contains(t, errOutput, "version")
}
