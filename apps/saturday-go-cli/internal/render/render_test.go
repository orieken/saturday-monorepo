package render_test

import (
	"bytes"
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/domain"
	"saturday/cli/internal/render"
)

func TestPluginList_HumanReadable(t *testing.T) {
	var buf bytes.Buffer
	listings := []domain.PluginListing{
		{Name: "atlas", Source: domain.SourceRegistry, Version: "0.0.1", Description: "maps dependencies"},
	}

	require.NoError(t, render.PluginList(&buf, listings, false))

	output := buf.String()
	assert.Contains(t, output, "atlas")
	assert.Contains(t, output, "0.0.1")
	assert.Contains(t, output, "maps dependencies")
}

func TestPluginList_HumanReadable_ShowsNoneInstalled(t *testing.T) {
	var buf bytes.Buffer

	require.NoError(t, render.PluginList(&buf, nil, false))

	assert.Contains(t, buf.String(), "none installed")
}

func TestPluginList_HumanReadable_StripsControlCharactersFromPluginSuppliedFields(t *testing.T) {
	var buf bytes.Buffer
	listings := []domain.PluginListing{
		{Name: "atlas", Source: domain.SourceRegistry, Version: "0.0.1\x1b[31m", Description: "\x1b]52;c;ZXZpbA==\x07maps dependencies"},
	}

	require.NoError(t, render.PluginList(&buf, listings, false))

	output := buf.String()
	assert.NotContains(t, output, "\x1b[31m")
	assert.NotContains(t, output, "\x1b]52;")
	assert.Contains(t, output, "0.0.1")
	assert.Contains(t, output, "maps dependencies")
}

func TestPluginList_HumanReadable_ShowsStatus(t *testing.T) {
	var buf bytes.Buffer
	listings := []domain.PluginListing{{Name: "k6", Status: domain.StatusNoMetadata}}

	require.NoError(t, render.PluginList(&buf, listings, false))

	assert.Contains(t, buf.String(), "no metadata")
}

func TestPluginList_JSON_PrintsTheSameFields(t *testing.T) {
	var buf bytes.Buffer
	listings := []domain.PluginListing{
		{Name: "atlas", Source: domain.SourceRegistry, Version: "0.0.1", Description: "maps dependencies", Status: domain.StatusOK},
	}

	require.NoError(t, render.PluginList(&buf, listings, true))

	var got []domain.PluginListing
	require.NoError(t, json.Unmarshal(buf.Bytes(), &got))
	require.Len(t, got, 1)
	assert.Equal(t, listings[0], got[0])
}

func TestHelp_ListsBuiltinsAndPlugins(t *testing.T) {
	var buf bytes.Buffer
	listing := domain.HelpListing{
		Builtins: []string{"help", "version", "plugin", "doctor"},
		Plugins:  []domain.PluginListing{{Name: "atlas", Description: "maps dependencies"}},
	}

	render.Help(&buf, listing)

	output := buf.String()
	for _, builtin := range listing.Builtins {
		assert.Contains(t, output, builtin)
	}
	assert.Contains(t, output, "atlas")
}

func TestVersion_HumanReadable(t *testing.T) {
	var buf bytes.Buffer

	require.NoError(t, render.Version(&buf, domain.VersionInfo{Version: "0.1.0", Commit: "a1b2c3d"}, false))

	assert.Equal(t, "saturday 0.1.0 (a1b2c3d)\n", buf.String())
}

func TestVersion_JSON_PrintsTheSameFields(t *testing.T) {
	var buf bytes.Buffer

	require.NoError(t, render.Version(&buf, domain.VersionInfo{Version: "0.1.0", Commit: "a1b2c3d"}, true))

	var got domain.VersionInfo
	require.NoError(t, json.Unmarshal(buf.Bytes(), &got))
	assert.Equal(t, domain.VersionInfo{Version: "0.1.0", Commit: "a1b2c3d"}, got)
}

func TestDoctor_PrintsTheStubMessage(t *testing.T) {
	var buf bytes.Buffer

	render.Doctor(&buf, "doctor is not available yet")

	assert.Equal(t, "doctor is not available yet\n", buf.String())
}

func TestPluginAdded_PrintsNameAndVersionButNotThePath(t *testing.T) {
	var buf bytes.Buffer
	entry := domain.PluginEntry{Name: "atlas", Version: "0.2.0", Path: "/Users/someone/bin/saturday-atlas"}

	render.PluginAdded(&buf, entry)

	assert.Equal(t, "Added plugin atlas 0.2.0\n", buf.String())
}

func TestPluginAdded_StripsControlCharactersFromThePluginSuppliedVersion(t *testing.T) {
	var buf bytes.Buffer

	render.PluginAdded(&buf, domain.PluginEntry{Name: "atlas", Version: "0.2.0\x1b[31m"})

	assert.Equal(t, "Added plugin atlas 0.2.0[31m\n", buf.String())
}

func TestPluginRemoved_NamesTheRemovedPlugin(t *testing.T) {
	var buf bytes.Buffer

	render.PluginRemoved(&buf, "atlas")

	assert.Equal(t, "Removed plugin atlas\n", buf.String())
}
