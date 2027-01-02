// Package testsupport builds the fake plugin binary shared by dispatch,
// registry, and metadata tests. It is test-only: no production package
// imports it.
package testsupport

import (
	"os/exec"
	"path/filepath"
	"runtime"
	"testing"
)

// BuildFakePlugin compiles internal/testsupport/fakeplugin into a temporary
// directory and returns its absolute path. It needs only the local Go
// toolchain and this module's already-resolved dependencies — no network,
// Docker, or Node. tb accepts both *testing.T and *testing.B.
func BuildFakePlugin(tb testing.TB) string {
	tb.Helper()
	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		tb.Fatal("testsupport: cannot determine its own source location")
	}
	moduleRoot := filepath.Join(filepath.Dir(thisFile), "..", "..")
	out := filepath.Join(tb.TempDir(), "fakeplugin")
	cmd := exec.Command("go", "build", "-o", out, "./internal/testsupport/fakeplugin")
	cmd.Dir = moduleRoot
	if output, err := cmd.CombinedOutput(); err != nil {
		tb.Fatalf("building fake plugin: %v\n%s", err, output)
	}
	return out
}
