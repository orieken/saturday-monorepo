package dispatch

import (
	"fmt"
	"os"
	"path/filepath"
	"time"

	"golang.org/x/sync/errgroup"

	"saturday/cli/internal/domain"
)

// maxConcurrentMetadataFetches bounds how many __metadata handshakes
// ListPlugins runs at once, so N installed plugins cost one handshake's
// timeout in the worst case, not N times it.
const maxConcurrentMetadataFetches = 8

// AddPlugin resolves path to an absolute, symlink-free location, runs its
// __metadata handshake, and registers it. It returns the registered entry so
// the caller can confirm what was added, and writes nothing to the registry
// on any validation failure.
func AddPlugin(registrar PluginRegistrar, fetcher MetadataFetcher, path string, force bool) (domain.PluginEntry, error) {
	absPath, err := resolveExecutablePath(path)
	if err != nil {
		return domain.PluginEntry{}, err
	}
	metadata, status := fetcher.Fetch(absPath)
	if status != domain.StatusOK {
		return domain.PluginEntry{}, fmt.Errorf("%s did not answer a valid __metadata handshake", path)
	}
	entry := domain.PluginEntry{Name: metadata.Name, Path: absPath, Version: metadata.Version, AddedAt: time.Now().UTC()}
	if err := registrar.Add(entry, force); err != nil {
		return domain.PluginEntry{}, err
	}
	return entry, nil
}

// RemovePlugin deletes only the registry entry for name; it never touches a
// same-named PATH binary.
func RemovePlugin(registrar PluginRegistrar, name string) error {
	return registrar.Remove(name)
}

// ListPlugins returns every plugin the resolver knows about, enriched with
// metadata-derived description where the plugin answers the handshake.
// Handshakes run concurrently (bounded by maxConcurrentMetadataFetches): a
// sequential loop would cost one handshake timeout per plugin, turning
// `help`/`plugin list`/`doctor` into the subprocess-exec equivalent of an N+1
// query as more plugins are installed.
func ListPlugins(resolver PluginResolver, fetcher MetadataFetcher) []domain.PluginListing {
	listings := resolver.List()
	fetchListingsConcurrently(listings, fetcher)
	return listings
}

func fetchListingsConcurrently(listings []domain.PluginListing, fetcher MetadataFetcher) {
	var g errgroup.Group
	g.SetLimit(maxConcurrentMetadataFetches)
	for i := range listings {
		if listings[i].Status == domain.StatusMissing {
			continue
		}
		i := i
		g.Go(func() error {
			enrichListing(&listings[i], fetcher)
			return nil
		})
	}
	_ = g.Wait()
}

func enrichListing(listing *domain.PluginListing, fetcher MetadataFetcher) {
	metadata, status := fetcher.Fetch(listing.Path)
	if status != domain.StatusOK {
		if listing.Status == domain.StatusOK {
			listing.Status = status
		}
		return
	}
	listing.Version = metadata.Version
	listing.Description = metadata.Description
}

func resolveExecutablePath(path string) (string, error) {
	resolved, err := filepath.EvalSymlinks(path)
	if err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	absPath, err := filepath.Abs(resolved)
	if err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	info, err := os.Stat(absPath)
	if err != nil {
		return "", fmt.Errorf("%s: %w", path, err)
	}
	if info.IsDir() || info.Mode()&0o111 == 0 {
		return "", fmt.Errorf("%s is not executable", path)
	}
	return absPath, nil
}
