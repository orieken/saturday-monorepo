// Package render is the presentation adapter: it turns the structured data
// dispatch produces into the text `saturday` prints, keeping formatting
// concerns out of internal/dispatch.
package render

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"
	"unicode"

	"charm.land/lipgloss/v2"

	"saturday/cli/internal/domain"
)

var headingStyle = lipgloss.NewStyle().Bold(true)

// PluginList prints every plugin with its source, version and description,
// or the same fields as JSON when asJSON is true.
func PluginList(w io.Writer, listings []domain.PluginListing, asJSON bool) error {
	if asJSON {
		return writeJSON(w, listings)
	}
	if _, err := fmt.Fprintln(w, headingStyle.Render("PLUGINS")); err != nil {
		return err
	}
	if len(listings) == 0 {
		_, err := fmt.Fprintln(w, "  (none installed)")
		return err
	}
	for _, listing := range listings {
		if _, err := fmt.Fprintln(w, formatPluginLine(listing)); err != nil {
			return err
		}
	}
	return nil
}

func formatPluginLine(listing domain.PluginListing) string {
	line := fmt.Sprintf("  %-20s %-10s %-10s %s", listing.Name, listing.Source, sanitizeForTerminal(listing.Version), sanitizeForTerminal(listing.Description))
	if listing.Status != domain.StatusOK {
		line += fmt.Sprintf(" [%s]", listing.Status)
	}
	return line
}

// sanitizeForTerminal strips control characters (including ESC, which starts
// every ANSI/CSI/OSC escape sequence) from a plugin-supplied string before it
// reaches the human-readable renderer. Version and Description come from the
// __metadata handshake, which only validates schemaVersion and name — a
// malicious or compromised plugin could otherwise use them to spoof terminal
// output, hide text, or trigger OSC-based clipboard injection via a command
// as unprivileged as `saturday help` or `plugin list`.
func sanitizeForTerminal(s string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsControl(r) {
			return -1
		}
		return r
	}, s)
}

// Help prints the built-in commands and every discoverable plugin.
func Help(w io.Writer, listing domain.HelpListing) {
	_, _ = fmt.Fprintln(w, headingStyle.Render("BUILT-IN COMMANDS"))
	for _, name := range listing.Builtins {
		_, _ = fmt.Fprintf(w, "  %s\n", name)
	}
	_, _ = fmt.Fprintln(w)
	_ = PluginList(w, listing.Plugins, false)
}

// Version prints `saturday <semver> (<commit>)`, or the same fields as JSON.
func Version(w io.Writer, info domain.VersionInfo, asJSON bool) error {
	if asJSON {
		return writeJSON(w, info)
	}
	_, err := fmt.Fprintf(w, "saturday %s (%s)\n", info.Version, info.Commit)
	return err
}

// PluginAdded confirms a registration. It prints the name and version, never
// the path: a path can hold the user's home directory, and demos record this
// line.
func PluginAdded(w io.Writer, entry domain.PluginEntry) {
	_, _ = fmt.Fprintf(w, "Added plugin %s %s\n", entry.Name, sanitizeForTerminal(entry.Version))
}

// PluginRemoved confirms that a registry entry was removed.
func PluginRemoved(w io.Writer, name string) {
	_, _ = fmt.Fprintf(w, "Removed plugin %s\n", sanitizeForTerminal(name))
}

// Doctor prints slice 1's doctor stub message.
func Doctor(w io.Writer, message string) {
	_, _ = fmt.Fprintln(w, message)
}

func writeJSON(w io.Writer, v any) error {
	encoder := json.NewEncoder(w)
	encoder.SetIndent("", "  ")
	return encoder.Encode(v)
}
