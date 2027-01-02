package domain

import "time"

// PluginEntry is one row of the persisted registry (~/.saturday/plugins.json).
type PluginEntry struct {
	Name    string    `json:"name"`
	Path    string    `json:"path"`
	Version string    `json:"version"`
	AddedAt time.Time `json:"addedAt"`
}

// ResolvedPlugin is the outcome of looking up a single name for dispatch.
type ResolvedPlugin struct {
	Name   string
	Path   string
	Source PluginSource
}

// PluginListing is one row of `saturday plugin list` or `saturday help`'s
// plugin section: a resolved plugin enriched with its metadata and status.
type PluginListing struct {
	Name        string       `json:"name"`
	Path        string       `json:"path"`
	Source      PluginSource `json:"source"`
	Version     string       `json:"version"`
	Description string       `json:"description"`
	Status      PluginStatus `json:"status"`
}
