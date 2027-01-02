// Package domain holds the pure types and validation rules shared by every
// other package in this module. It has no dependency on os/exec or any other
// internal package.
package domain

// PluginStatus annotates a PluginListing or a metadata fetch outcome.
type PluginStatus string

const (
	// StatusOK means the plugin is usable and, where checked, answered a
	// valid __metadata handshake.
	StatusOK PluginStatus = ""
	// StatusMissing means a registry entry's path no longer exists on disk.
	StatusMissing PluginStatus = "missing"
	// StatusShadowed means a PATH plugin shares a name with a registry entry,
	// which always wins dispatch.
	StatusShadowed PluginStatus = "shadowed"
	// StatusNoMetadata means the plugin did not answer __metadata within the
	// handshake timeout. It still dispatches normally.
	StatusNoMetadata PluginStatus = "no metadata"
	// StatusIncompatible means the plugin answered __metadata with an
	// unsupported schemaVersion or a malformed response. It still dispatches
	// normally, but plugin add refuses to register it.
	StatusIncompatible PluginStatus = "incompatible"
)

// PluginSource says where a resolved plugin's path came from.
type PluginSource string

const (
	SourceRegistry PluginSource = "registry"
	SourcePath     PluginSource = "PATH"
)
