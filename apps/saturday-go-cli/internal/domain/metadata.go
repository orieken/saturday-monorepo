package domain

import (
	"encoding/json"
	"fmt"
	"regexp"
)

// SupportedSchemaVersion is the only __metadata schemaVersion slice 1 accepts.
const SupportedSchemaVersion = 1

var pluginNamePattern = regexp.MustCompile(`^[a-z][a-z0-9-]{0,31}$`)

// PluginMetadata is the __metadata handshake's wire shape. Checks is accepted
// as opaque, unvalidated JSON and is never read in slice 1, so an unknown key
// inside it does not trigger DisallowUnknownFields at the top level.
type PluginMetadata struct {
	SchemaVersion int             `json:"schemaVersion"`
	Name          string          `json:"name"`
	Version       string          `json:"version"`
	Description   string          `json:"description"`
	Checks        json.RawMessage `json:"checks,omitempty"`
}

// ValidatePluginName reports whether name matches the handshake and registry
// naming rule: lowercase, starts with a letter, up to 32 characters.
func ValidatePluginName(name string) bool {
	return pluginNamePattern.MatchString(name)
}

// ValidateMetadata enforces the __metadata contract: schemaVersion must be
// exactly SupportedSchemaVersion and name must satisfy ValidatePluginName.
func ValidateMetadata(m PluginMetadata) error {
	if m.SchemaVersion != SupportedSchemaVersion {
		return fmt.Errorf("unsupported schemaVersion %d", m.SchemaVersion)
	}
	if !ValidatePluginName(m.Name) {
		return fmt.Errorf("invalid plugin name %q", m.Name)
	}
	return nil
}
