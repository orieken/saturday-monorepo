// Package registry is the adapter implementing dispatch.PluginResolver and
// dispatch.PluginRegistrar over ~/.saturday/plugins.json (or
// $SATURDAY_HOME/plugins.json) merged with PATH discovery. It is the only
// package that touches the filesystem for plugin location data.
package registry

import (
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"

	"saturday/cli/internal/domain"
)

const fileMode = 0o600
const dirMode = 0o700

// Store reads and writes the registry rooted at Dir.
type Store struct {
	Dir string
}

// Home returns $SATURDAY_HOME when set, otherwise ~/.saturday.
func Home() string {
	if home := os.Getenv("SATURDAY_HOME"); home != "" {
		return home
	}
	userHome, err := os.UserHomeDir()
	if err != nil {
		return ".saturday"
	}
	return filepath.Join(userHome, ".saturday")
}

// New builds a Store rooted at dir.
func New(dir string) *Store {
	return &Store{Dir: dir}
}

func (s *Store) path() string {
	return filepath.Join(s.Dir, "plugins.json")
}

type registryFile struct {
	Plugins []domain.PluginEntry `json:"plugins"`
}

// Validate reports a registry file that exists but is not valid JSON,
// without writing anything. cmd/saturday calls this once at startup so a
// corrupt registry is never silently overwritten.
func (s *Store) Validate() error {
	_, err := s.load()
	return err
}

func (s *Store) load() (registryFile, error) {
	data, err := os.ReadFile(s.path())
	if errors.Is(err, os.ErrNotExist) {
		return registryFile{}, nil
	}
	if err != nil {
		return registryFile{}, err
	}
	var file registryFile
	if err := json.Unmarshal(data, &file); err != nil {
		return registryFile{}, fmt.Errorf("%s: %w", s.path(), err)
	}
	return file, nil
}

// Add registers entry, or updates it in place when force is true and the
// name already exists. Returns an error without writing when the name
// already exists and force is false.
func (s *Store) Add(entry domain.PluginEntry, force bool) error {
	file, err := s.load()
	if err != nil {
		return err
	}
	for i, existing := range file.Plugins {
		if existing.Name != entry.Name {
			continue
		}
		if !force {
			return fmt.Errorf("plugin %q is already registered; use --force to overwrite", entry.Name)
		}
		file.Plugins[i] = entry
		return s.writeAtomic(file)
	}
	file.Plugins = append(file.Plugins, entry)
	return s.writeAtomic(file)
}

// ErrNotRegistered reports a Remove of a name the registry does not hold.
var ErrNotRegistered = errors.New("is not registered")

// Remove deletes only the registry entry named name. It never touches a
// same-named PATH binary. A name the registry does not hold is an error, and
// nothing is written, so `plugin remove` never confirms a removal that did not
// happen.
func (s *Store) Remove(name string) error {
	file, err := s.load()
	if err != nil {
		return err
	}
	kept := file.Plugins[:0]
	for _, existing := range file.Plugins {
		if existing.Name != name {
			kept = append(kept, existing)
		}
	}
	if len(kept) == len(file.Plugins) {
		return fmt.Errorf("plugin %q %w", name, ErrNotRegistered)
	}
	file.Plugins = kept
	return s.writeAtomic(file)
}

func (s *Store) writeAtomic(file registryFile) error {
	if err := os.MkdirAll(s.Dir, dirMode); err != nil {
		return err
	}
	if err := os.Chmod(s.Dir, dirMode); err != nil {
		return err
	}
	data, err := json.MarshalIndent(file, "", "  ")
	if err != nil {
		return err
	}
	return writeFileAtomic(s.Dir, s.path(), data)
}

func writeFileAtomic(dir, finalPath string, data []byte) error {
	tmp, err := os.CreateTemp(dir, "plugins-*.json.tmp")
	if err != nil {
		return err
	}
	defer func() { _ = os.Remove(tmp.Name()) }()
	if err := writeAndClose(tmp, data); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), finalPath)
}

func writeAndClose(tmp *os.File, data []byte) error {
	if _, err := tmp.Write(data); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Chmod(fileMode); err != nil {
		_ = tmp.Close()
		return err
	}
	return tmp.Close()
}

// Resolve prefers a registry entry, falling back to a PATH binary named
// saturday-<name>.
func (s *Store) Resolve(name string) (domain.ResolvedPlugin, bool) {
	if file, err := s.load(); err == nil {
		for _, entry := range file.Plugins {
			if entry.Name == name {
				return domain.ResolvedPlugin{Name: name, Path: entry.Path, Source: domain.SourceRegistry}, true
			}
		}
	}
	if path, ok := pathPlugin(name); ok {
		return domain.ResolvedPlugin{Name: name, Path: path, Source: domain.SourcePath}, true
	}
	return domain.ResolvedPlugin{}, false
}

// List merges the registry with PATH discovery: a PATH entry also present in
// the registry is marked shadowed, and a registry entry whose path no longer
// exists is marked missing.
func (s *Store) List() []domain.PluginListing {
	file, _ := s.load()
	registered := make(map[string]bool, len(file.Plugins))
	listings := make([]domain.PluginListing, 0, len(file.Plugins))
	for _, entry := range file.Plugins {
		registered[entry.Name] = true
		listings = append(listings, registryListing(entry))
	}
	for name, path := range pathPlugins() {
		status := domain.StatusOK
		if registered[name] {
			status = domain.StatusShadowed
		}
		listings = append(listings, domain.PluginListing{Name: name, Path: path, Source: domain.SourcePath, Status: status})
	}
	sort.Slice(listings, func(i, j int) bool { return listings[i].Name < listings[j].Name })
	return listings
}

func registryListing(entry domain.PluginEntry) domain.PluginListing {
	status := domain.StatusOK
	if !isExecutable(entry.Path) {
		status = domain.StatusMissing
	}
	return domain.PluginListing{Name: entry.Name, Path: entry.Path, Source: domain.SourceRegistry, Version: entry.Version, Status: status}
}

func pathPlugin(name string) (string, bool) {
	path, err := exec.LookPath("saturday-" + name)
	if err != nil {
		return "", false
	}
	return path, true
}

// pathPlugins scans every directory on PATH for saturday-<name> executables,
// keeping the first match per name the way PATH lookup normally works.
func pathPlugins() map[string]string {
	found := map[string]string{}
	for _, dir := range filepath.SplitList(os.Getenv("PATH")) {
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}
		collectPathPlugins(dir, entries, found)
	}
	return found
}

func collectPathPlugins(dir string, entries []os.DirEntry, found map[string]string) {
	for _, entry := range entries {
		name, path, ok := pathPluginCandidate(dir, entry)
		if !ok {
			continue
		}
		if _, exists := found[name]; exists {
			continue
		}
		found[name] = path
	}
}

// pathPluginCandidate reports whether entry is a saturday-<name> executable
// directly inside dir, returning the plugin name and its full path.
func pathPluginCandidate(dir string, entry os.DirEntry) (name, path string, ok bool) {
	name, ok = strings.CutPrefix(entry.Name(), "saturday-")
	if !ok || name == "" || entry.IsDir() {
		return "", "", false
	}
	path = filepath.Join(dir, entry.Name())
	if !isExecutable(path) {
		return "", "", false
	}
	return name, path, true
}

func isExecutable(path string) bool {
	info, err := os.Stat(path)
	if err != nil || info.IsDir() {
		return false
	}
	return info.Mode()&0o111 != 0
}
