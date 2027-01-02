package metadata_test

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/domain"
	"saturday/cli/internal/metadata"
	"saturday/cli/internal/testsupport"
)

func TestFetch_ReturnsValidMetadata(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":1,"name":"atlas","version":"0.0.1","description":"maps a Saturday suite"}`)

	got, status := metadata.New().Fetch(fakePath)

	require.Equal(t, domain.StatusOK, status)
	assert.Equal(t, "atlas", got.Name)
	assert.Equal(t, "0.0.1", got.Version)
}

func TestFetch_TimesOutAgainstAHungPluginWithoutHanging(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_SLEEP_MS", "3000") // longer than metadata.Timeout

	start := time.Now()
	_, status := metadata.New().Fetch(fakePath)
	elapsed := time.Since(start)

	assert.Equal(t, domain.StatusNoMetadata, status)
	assert.Less(t, elapsed, 3*time.Second, "Fetch must return around its own 2s timeout, not wait for the plugin")
}

func TestFetch_CapsStdoutReadWithoutHangingOrExhaustingMemory(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_OUTPUT_SIZE", "1000000") // far beyond metadata.MaxBytes

	start := time.Now()
	_, status := metadata.New().Fetch(fakePath)
	elapsed := time.Since(start)

	assert.NotEqual(t, domain.StatusOK, status, "1MB of filler is never valid metadata JSON")
	assert.Less(t, elapsed, 3*time.Second)
}

func TestFetch_RejectsAnUnsupportedSchemaVersion(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":2,"name":"atlas"}`)

	_, status := metadata.New().Fetch(fakePath)

	assert.Equal(t, domain.StatusIncompatible, status)
}

func TestFetch_RejectsAnUnknownTopLevelKey(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":1,"name":"atlas","unknownField":true}`)

	_, status := metadata.New().Fetch(fakePath)

	assert.Equal(t, domain.StatusIncompatible, status)
}

func TestFetch_RejectsMalformedJSON(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_METADATA_JSON", `not json at all`)

	_, status := metadata.New().Fetch(fakePath)

	assert.Equal(t, domain.StatusIncompatible, status)
}

func TestFetch_IgnoresAnOptionalChecksArray(t *testing.T) {
	fakePath := testsupport.BuildFakePlugin(t)
	t.Setenv("FAKE_METADATA_JSON", `{"schemaVersion":1,"name":"atlas","checks":[{"anything":"goes"}]}`)

	_, status := metadata.New().Fetch(fakePath)

	assert.Equal(t, domain.StatusOK, status)
}

func TestFetch_NonExistentPathIsNoMetadataNotAPanic(t *testing.T) {
	_, status := metadata.New().Fetch("/no/such/plugin/binary")

	assert.Equal(t, domain.StatusNoMetadata, status)
}
