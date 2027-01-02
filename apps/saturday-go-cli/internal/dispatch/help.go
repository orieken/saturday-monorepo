package dispatch

import "saturday/cli/internal/domain"

// Help lists the built-in commands and every discoverable plugin.
func Help(resolver PluginResolver, fetcher MetadataFetcher) domain.HelpListing {
	return domain.HelpListing{Builtins: ReservedCommands, Plugins: ListPlugins(resolver, fetcher)}
}

// DoctorNotAvailableMessage is slice 1's entire `doctor` behavior: a stub.
// None of slice 2's checks exist yet.
const DoctorNotAvailableMessage = "doctor is not available yet"
