package domain

// HelpListing is the data `saturday help` renders: the built-in commands
// plus every discoverable plugin.
type HelpListing struct {
	Builtins []string
	Plugins  []PluginListing
}

// VersionInfo is the data `saturday version` renders.
type VersionInfo struct {
	Version string `json:"version"`
	Commit  string `json:"commit"`
}
