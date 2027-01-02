package dispatch_test

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"

	"saturday/cli/internal/dispatch"
	"saturday/cli/internal/domain"
)

type fakeRegistrar struct {
	addErr         error
	removeErr      error
	added          []domain.PluginEntry
	removedName    string
	addForceCalled bool
}

func (f *fakeRegistrar) Add(entry domain.PluginEntry, force bool) error {
	f.addForceCalled = force
	if f.addErr != nil {
		return f.addErr
	}
	f.added = append(f.added, entry)
	return nil
}

func (f *fakeRegistrar) Remove(name string) error {
	f.removedName = name
	return f.removeErr
}

type fakeFetcher struct {
	metadata domain.PluginMetadata
	status   domain.PluginStatus
}

func (f fakeFetcher) Fetch(string) (domain.PluginMetadata, domain.PluginStatus) {
	return f.metadata, f.status
}

func writeExecutable(t *testing.T, path string) {
	t.Helper()
	require.NoError(t, os.WriteFile(path, []byte("#!/bin/sh\n"), 0o755))
}

func TestAddPlugin_RegistersAValidPlugin(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "saturday-fake")
	writeExecutable(t, path)
	registrar := &fakeRegistrar{}
	fetcher := fakeFetcher{metadata: domain.PluginMetadata{Name: "fake", Version: "1.0.0"}, status: domain.StatusOK}

	entry, err := dispatch.AddPlugin(registrar, fetcher, path, false)

	require.NoError(t, err)
	assert.Equal(t, "fake", entry.Name)
	assert.Equal(t, "1.0.0", entry.Version)
	require.Len(t, registrar.added, 1)
	assert.Equal(t, "fake", registrar.added[0].Name)
	assert.Equal(t, "1.0.0", registrar.added[0].Version)
	assert.False(t, registrar.addForceCalled)
}

func TestAddPlugin_RejectsANonExecutablePathWithoutWriting(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "not-executable")
	require.NoError(t, os.WriteFile(path, []byte("plain text"), 0o644))
	registrar := &fakeRegistrar{}
	fetcher := fakeFetcher{status: domain.StatusOK}

	_, err := dispatch.AddPlugin(registrar, fetcher, path, false)

	assert.Error(t, err)
	assert.Empty(t, registrar.added)
}

func TestAddPlugin_RejectsInvalidMetadataWithoutWriting(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "saturday-fake")
	writeExecutable(t, path)
	registrar := &fakeRegistrar{}
	fetcher := fakeFetcher{status: domain.StatusIncompatible}

	_, err := dispatch.AddPlugin(registrar, fetcher, path, false)

	assert.Error(t, err)
	assert.Empty(t, registrar.added)
}

func TestAddPlugin_PassesForceThrough(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "saturday-fake")
	writeExecutable(t, path)
	registrar := &fakeRegistrar{}
	fetcher := fakeFetcher{metadata: domain.PluginMetadata{Name: "fake"}, status: domain.StatusOK}

	_, err := dispatch.AddPlugin(registrar, fetcher, path, true)

	require.NoError(t, err)
	assert.True(t, registrar.addForceCalled)
}

func TestAddPlugin_PropagatesARegistrarNameCollisionError(t *testing.T) {
	dir := t.TempDir()
	path := filepath.Join(dir, "saturday-fake")
	writeExecutable(t, path)
	registrar := &fakeRegistrar{addErr: errors.New("plugin \"fake\" is already registered")}
	fetcher := fakeFetcher{metadata: domain.PluginMetadata{Name: "fake"}, status: domain.StatusOK}

	entry, err := dispatch.AddPlugin(registrar, fetcher, path, false)

	assert.Error(t, err)
	assert.Empty(t, entry.Name, "a failed registration must not report an entry as added")
}

func TestRemovePlugin_DelegatesToTheRegistrar(t *testing.T) {
	registrar := &fakeRegistrar{}
	require.NoError(t, dispatch.RemovePlugin(registrar, "atlas"))
	assert.Equal(t, "atlas", registrar.removedName)
}

type fakeResolverWithListing struct {
	listing []domain.PluginListing
}

func (f fakeResolverWithListing) Resolve(string) (domain.ResolvedPlugin, bool) {
	return domain.ResolvedPlugin{}, false
}

func (f fakeResolverWithListing) List() []domain.PluginListing {
	return f.listing
}

func TestListPlugins_EnrichesWithMetadataWhenTheHandshakeSucceeds(t *testing.T) {
	resolver := fakeResolverWithListing{listing: []domain.PluginListing{{Name: "atlas", Path: "/bin/true"}}}
	fetcher := fakeFetcher{metadata: domain.PluginMetadata{Version: "2.0.0", Description: "maps dependencies"}, status: domain.StatusOK}

	got := dispatch.ListPlugins(resolver, fetcher)

	require.Len(t, got, 1)
	assert.Equal(t, "2.0.0", got[0].Version)
	assert.Equal(t, "maps dependencies", got[0].Description)
}

func TestListPlugins_MarksNoMetadataAndStillLists(t *testing.T) {
	resolver := fakeResolverWithListing{listing: []domain.PluginListing{{Name: "k6", Path: "/bin/true"}}}
	fetcher := fakeFetcher{status: domain.StatusNoMetadata}

	got := dispatch.ListPlugins(resolver, fetcher)

	require.Len(t, got, 1)
	assert.Equal(t, domain.StatusNoMetadata, got[0].Status)
}

func TestListPlugins_MarksIncompatibleAndStillLists(t *testing.T) {
	resolver := fakeResolverWithListing{listing: []domain.PluginListing{{Name: "old", Path: "/bin/true"}}}
	fetcher := fakeFetcher{status: domain.StatusIncompatible}

	got := dispatch.ListPlugins(resolver, fetcher)

	require.Len(t, got, 1)
	assert.Equal(t, domain.StatusIncompatible, got[0].Status)
}

func TestListPlugins_SkipsTheHandshakeForAMissingPlugin(t *testing.T) {
	called := false
	resolver := fakeResolverWithListing{listing: []domain.PluginListing{{Name: "gone", Path: "/no/such/path", Status: domain.StatusMissing}}}
	fetcher := trackingFetcher{called: &called}

	got := dispatch.ListPlugins(resolver, fetcher)

	require.Len(t, got, 1)
	assert.Equal(t, domain.StatusMissing, got[0].Status)
	assert.False(t, called)
}

type trackingFetcher struct {
	called *bool
}

func (f trackingFetcher) Fetch(string) (domain.PluginMetadata, domain.PluginStatus) {
	*f.called = true
	return domain.PluginMetadata{}, domain.StatusOK
}

type slowFetcher struct {
	delay time.Duration
}

func (f slowFetcher) Fetch(string) (domain.PluginMetadata, domain.PluginStatus) {
	time.Sleep(f.delay)
	return domain.PluginMetadata{Version: "1.0.0"}, domain.StatusOK
}

// TestListPlugins_FetchesMetadataConcurrentlyNotOncePerPlugin is the fitness
// function performance-engineer.md's N+1 finding required: a sequential loop
// over per-plugin __metadata handshakes would cost one handshake's delay
// times the plugin count. Bounded-concurrency fetch must stay close to one
// delay regardless of how many plugins are installed.
func TestListPlugins_FetchesMetadataConcurrentlyNotOncePerPlugin(t *testing.T) {
	const pluginCount = 6
	const perFetchDelay = 200 * time.Millisecond
	listing := make([]domain.PluginListing, pluginCount)
	for i := range listing {
		listing[i] = domain.PluginListing{Name: fmt.Sprintf("plugin%d", i), Path: "/bin/true"}
	}
	resolver := fakeResolverWithListing{listing: listing}
	fetcher := slowFetcher{delay: perFetchDelay}

	start := time.Now()
	got := dispatch.ListPlugins(resolver, fetcher)
	elapsed := time.Since(start)

	require.Len(t, got, pluginCount)
	assert.Less(t, elapsed, time.Duration(pluginCount-1)*perFetchDelay,
		"ListPlugins must fetch plugin metadata concurrently, not in a sequential per-plugin loop")
}
