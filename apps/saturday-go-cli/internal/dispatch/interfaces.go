// Package dispatch is the use-case layer: built-in command matching, plugin
// resolution, and run/exit-code mapping. It defines the interfaces its
// adapters (internal/registry, internal/metadata) implement, and never
// imports either of them directly — only cmd/saturday wires the concrete
// adapters in.
package dispatch

import "saturday/cli/internal/domain"

// PluginResolver finds a plugin by name and lists every known plugin,
// merging the persisted registry with PATH discovery.
type PluginResolver interface {
	Resolve(name string) (domain.ResolvedPlugin, bool)
	List() []domain.PluginListing
}

// PluginRegistrar mutates the persisted registry.
type PluginRegistrar interface {
	Add(entry domain.PluginEntry, force bool) error
	Remove(name string) error
}

// MetadataFetcher runs a plugin's __metadata handshake under the handshake's
// own timeout and read cap.
type MetadataFetcher interface {
	Fetch(path string) (domain.PluginMetadata, domain.PluginStatus)
}

// ReservedCommands are the built-in names a plugin may never shadow.
var ReservedCommands = []string{"help", "version", "plugin", "doctor"}

// IsReserved reports whether name is a built-in command.
func IsReserved(name string) bool {
	for _, reserved := range ReservedCommands {
		if reserved == name {
			return true
		}
	}
	return false
}
