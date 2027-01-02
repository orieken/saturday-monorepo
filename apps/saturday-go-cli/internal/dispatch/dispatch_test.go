package dispatch_test

import (
	"bytes"
	"syscall"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/dispatch"
	"saturday/cli/internal/domain"
	"saturday/cli/internal/testsupport"
)

// fakeResolver is a minimal dispatch.PluginResolver double for tests that
// don't need the real registry/PATH merge logic.
type fakeResolver struct {
	plugins map[string]domain.ResolvedPlugin
	listing []domain.PluginListing
}

func (f fakeResolver) Resolve(name string) (domain.ResolvedPlugin, bool) {
	plugin, ok := f.plugins[name]
	return plugin, ok
}

func (f fakeResolver) List() []domain.PluginListing {
	return f.listing
}

func TestDispatcher_Run_MirrorsExitCode(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	cases := []struct {
		name     string
		exitCode string
		want     int
	}{
		{"zero", "0", 0},
		{"nonzero", "7", 7},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			t.Setenv("FAKE_EXIT_CODE", tc.exitCode)
			resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
				"fake": {Name: "fake", Path: fakePath, Source: domain.SourceRegistry},
			}}
			var stdout, stderr bytes.Buffer
			d := &dispatch.Dispatcher{Resolver: resolver, Stdout: &stdout, Stderr: &stderr}
			got := d.Run("fake", []string{"a", "b"})
			assert.Equal(t, tc.want, got)
			assert.Equal(t, "a b\n", stdout.String())
		})
	}
}

func TestDispatcher_Run_SignalKilledPluginExits128PlusSignal(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_SIGNAL", "9") // SIGKILL
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
		"fake": {Name: "fake", Path: fakePath, Source: domain.SourceRegistry},
	}}
	var stdout, stderr bytes.Buffer
	d := &dispatch.Dispatcher{Resolver: resolver, Stdout: &stdout, Stderr: &stderr}
	got := d.Run("fake", nil)
	require.Equal(t, 128+int(syscall.SIGKILL), got)
}

func TestDispatcher_Run_NotFoundExits2AndListsInstalledPlugins(t *testing.T) {
	resolver := fakeResolver{
		plugins: map[string]domain.ResolvedPlugin{},
		listing: []domain.PluginListing{{Name: "atlas"}},
	}
	var stdout, stderr bytes.Buffer
	d := &dispatch.Dispatcher{Resolver: resolver, Stdout: &stdout, Stderr: &stderr}
	got := d.Run("missing", nil)
	assert.Equal(t, 2, got)
	assert.Contains(t, stderr.String(), "atlas")
	assert.Contains(t, stderr.String(), "saturday plugin add")
}

func TestDispatcher_Run_RegistryEntryWithAMissingPathExits2WithThatMessage(t *testing.T) {
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
		"gone": {Name: "gone", Path: "/no/such/path/saturday-gone", Source: domain.SourceRegistry},
	}}
	var stdout, stderr bytes.Buffer
	d := &dispatch.Dispatcher{Resolver: resolver, Stdout: &stdout, Stderr: &stderr}

	got := d.Run("gone", nil)

	assert.Equal(t, 2, got)
	assert.Contains(t, stderr.String(), "missing")
}

func TestDispatcher_Run_NotFoundWithNoPluginsInstalled(t *testing.T) {
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{}}
	var stdout, stderr bytes.Buffer
	d := &dispatch.Dispatcher{Resolver: resolver, Stdout: &stdout, Stderr: &stderr}
	got := d.Run("missing", nil)
	assert.Equal(t, 2, got)
	assert.Contains(t, stderr.String(), "No plugins installed")
}

func TestIsReserved(t *testing.T) {
	for _, name := range dispatch.ReservedCommands {
		assert.True(t, dispatch.IsReserved(name))
	}
	assert.False(t, dispatch.IsReserved("atlas"))
}

func TestWarnIfShadowedBuiltin_WarnsExactlyOnceWhenAPluginSharesABuiltinName(t *testing.T) {
	for _, name := range dispatch.ReservedCommands {
		t.Run(name, func(t *testing.T) {
			resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
				name: {Name: name, Path: "/bin/true", Source: domain.SourceRegistry},
			}}
			var stderr bytes.Buffer
			dispatch.WarnIfShadowedBuiltin(resolver, name, &stderr)
			output := stderr.String()
			assert.Contains(t, output, name)
			assert.Equal(t, 1, bytes.Count([]byte(output), []byte("\n")), "expected exactly one warning line")
		})
	}
}

func TestWarnIfShadowedBuiltin_SilentWhenNoCollision(t *testing.T) {
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{}}
	var stderr bytes.Buffer
	dispatch.WarnIfShadowedBuiltin(resolver, "help", &stderr)
	assert.Empty(t, stderr.String())
}

func TestWarnIfShadowedBuiltin_SilentForNonReservedNames(t *testing.T) {
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
		"atlas": {Name: "atlas", Path: "/bin/true", Source: domain.SourceRegistry},
	}}
	var stderr bytes.Buffer
	dispatch.WarnIfShadowedBuiltin(resolver, "atlas", &stderr)
	assert.Empty(t, stderr.String())
}
