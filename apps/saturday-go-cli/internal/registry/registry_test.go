package registry_test

import (
	"os"
	"path/filepath"
	"runtime"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/domain"
	"saturday/cli/internal/registry"
)

func TestHome_UsesSaturdayHomeWhenSet(t *testing.T) {
	t.Setenv("SATURDAY_HOME", "/tmp/custom-saturday-home")
	assert.Equal(t, "/tmp/custom-saturday-home", registry.Home())
}

func TestHome_DefaultsToDotSaturdayUnderUserHome(t *testing.T) {
	t.Setenv("SATURDAY_HOME", "")
	userHome, err := os.UserHomeDir()
	require.NoError(t, err)
	assert.Equal(t, filepath.Join(userHome, ".saturday"), registry.Home())
}

func newEntry(name string) domain.PluginEntry {
	return domain.PluginEntry{Name: name, Path: "/usr/local/bin/saturday-" + name, Version: "1.0.0", AddedAt: time.Now().UTC()}
}

func TestStore_AddThenResolve_PrefersTheRegistry(t *testing.T) {
	store := registry.New(t.TempDir())
	require.NoError(t, store.Add(newEntry("atlas"), false))

	resolved, found := store.Resolve("atlas")

	require.True(t, found)
	assert.Equal(t, domain.SourceRegistry, resolved.Source)
	assert.Equal(t, "/usr/local/bin/saturday-atlas", resolved.Path)
}

func TestStore_Add_RejectsADuplicateNameWithoutForce(t *testing.T) {
	store := registry.New(t.TempDir())
	require.NoError(t, store.Add(newEntry("atlas"), false))

	err := store.Add(newEntry("atlas"), false)

	assert.Error(t, err)
}

func TestStore_Add_OverwritesADuplicateNameWithForce(t *testing.T) {
	store := registry.New(t.TempDir())
	require.NoError(t, store.Add(newEntry("atlas"), false))
	updated := newEntry("atlas")
	updated.Version = "2.0.0"

	err := store.Add(updated, true)

	require.NoError(t, err)
	resolved, _ := store.Resolve("atlas")
	assert.Equal(t, "/usr/local/bin/saturday-atlas", resolved.Path)
	listing := store.List()
	require.Len(t, listing, 1)
	assert.Equal(t, "2.0.0", listing[0].Version)
}

func TestStore_Remove_DeletesOnlyTheRegistryEntry(t *testing.T) {
	store := registry.New(t.TempDir())
	require.NoError(t, store.Add(newEntry("atlas"), false))

	require.NoError(t, store.Remove("atlas"))

	_, found := store.Resolve("atlas")
	assert.False(t, found)
}

func TestStore_Remove_RejectsANameThatIsNotRegisteredWithoutWriting(t *testing.T) {
	store := registry.New(t.TempDir())

	err := store.Remove("ghost")

	assert.ErrorIs(t, err, registry.ErrNotRegistered)
	assert.Contains(t, err.Error(), `plugin "ghost" is not registered`)
	assert.NoFileExists(t, filepath.Join(store.Dir, "plugins.json"))
}

func TestStore_WritesAreAtomicAndPermissioned(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("POSIX file-mode semantics only")
	}
	dir := t.TempDir()
	store := registry.New(dir)
	require.NoError(t, store.Add(newEntry("atlas"), false))

	dirInfo, err := os.Stat(dir)
	require.NoError(t, err)
	assert.Equal(t, os.FileMode(0o700), dirInfo.Mode().Perm())

	fileInfo, err := os.Stat(filepath.Join(dir, "plugins.json"))
	require.NoError(t, err)
	assert.Equal(t, os.FileMode(0o600), fileInfo.Mode().Perm())

	entries, err := os.ReadDir(dir)
	require.NoError(t, err)
	for _, entry := range entries {
		assert.NotContains(t, entry.Name(), ".tmp", "a temp file must not survive a successful write")
	}
}

func TestStore_Validate_RejectsInvalidJSONAndReportsItsPath(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "plugins.json")
	require.NoError(t, os.WriteFile(path, []byte("{not valid json"), 0o600))
	store := registry.New(dir)

	err := store.Validate()

	require.Error(t, err)
	assert.Contains(t, err.Error(), path)
}

func TestStore_InvalidJSON_NeverGetsOverwritten(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "plugins.json")
	original := []byte("{not valid json")
	require.NoError(t, os.WriteFile(path, original, 0o600))
	store := registry.New(dir)

	err := store.Add(newEntry("atlas"), false)
	require.Error(t, err)

	onDisk, readErr := os.ReadFile(path)
	require.NoError(t, readErr)
	assert.Equal(t, original, onDisk)
}

// withTempPathPlugin puts one executable named saturday-<name> on a PATH
// containing only dir, and restores the real PATH afterwards.
func withTempPathPlugin(t *testing.T, name string) string {
	t.Helper()
	dir := t.TempDir()
	path := filepath.Join(dir, "saturday-"+name)
	require.NoError(t, os.WriteFile(path, []byte("#!/bin/sh\n"), 0o755))
	t.Setenv("PATH", dir)
	return path
}

func TestStore_Resolve_FallsBackToPathWhenNotRegistered(t *testing.T) {
	pathBin := withTempPathPlugin(t, "k6")
	store := registry.New(t.TempDir())

	resolved, found := store.Resolve("k6")

	require.True(t, found)
	assert.Equal(t, domain.SourcePath, resolved.Source)
	assert.Equal(t, pathBin, resolved.Path)
}

func TestStore_List_MarksAPathEntryShadowedWhenAlsoRegistered(t *testing.T) {
	pathBin := withTempPathPlugin(t, "atlas")
	store := registry.New(t.TempDir())
	entry := newEntry("atlas")
	entry.Path = pathBin // must exist on disk so the registry entry isn't marked missing
	require.NoError(t, store.Add(entry, false))

	listings := store.List()

	var pathListing, registryListing *domain.PluginListing
	for i := range listings {
		switch listings[i].Source {
		case domain.SourcePath:
			pathListing = &listings[i]
		case domain.SourceRegistry:
			registryListing = &listings[i]
		}
	}
	require.NotNil(t, pathListing)
	require.NotNil(t, registryListing)
	assert.Equal(t, domain.StatusShadowed, pathListing.Status)
	assert.Equal(t, domain.StatusOK, registryListing.Status)
}

func TestStore_List_MarksARegistryEntryMissingWhenItsPathIsGone(t *testing.T) {
	t.Setenv("PATH", t.TempDir())
	store := registry.New(t.TempDir())
	entry := newEntry("gone")
	entry.Path = filepath.Join(t.TempDir(), "does-not-exist")
	require.NoError(t, store.Add(entry, false))

	listings := store.List()

	require.Len(t, listings, 1)
	assert.Equal(t, domain.StatusMissing, listings[0].Status)
}

func TestStore_Resolve_AlwaysPrefersTheRegistryOverAnIdenticallyNamedPathPlugin(t *testing.T) {
	withTempPathPlugin(t, "atlas")
	store := registry.New(t.TempDir())
	entry := newEntry("atlas")
	entry.Path = "/registry/wins/saturday-atlas"
	require.NoError(t, store.Add(entry, false))

	resolved, found := store.Resolve("atlas")

	require.True(t, found)
	assert.Equal(t, domain.SourceRegistry, resolved.Source)
	assert.Equal(t, "/registry/wins/saturday-atlas", resolved.Path)
}
