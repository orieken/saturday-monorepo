package dispatch_test

import (
	"io"
	"testing"

	"saturday/cli/internal/dispatch"
	"saturday/cli/internal/domain"
	"saturday/cli/internal/testsupport"
)

// BenchmarkDispatcher_Run measures dispatch overhead against a no-op fake
// plugin that exits immediately. The NFR (<50ms before the plugin starts) is
// read from this benchmark's ns/op by a human in slice 1 — see
// architecture-notes.md's dispatch-overhead decision — rather than gated by
// CI, since wall-clock benchmarks are noisy on shared runners.
func BenchmarkDispatcher_Run(b *testing.B) {
	fakePath := testsupport.BuildFakePlugin(b)
	resolver := fakeResolver{plugins: map[string]domain.ResolvedPlugin{
		"fake": {Name: "fake", Path: fakePath, Source: domain.SourceRegistry},
	}}
	d := &dispatch.Dispatcher{Resolver: resolver, Stdout: io.Discard, Stderr: io.Discard}

	b.ResetTimer()
	for range b.N {
		d.Run("fake", nil)
	}
}
