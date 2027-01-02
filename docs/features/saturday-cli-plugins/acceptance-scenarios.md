---
feature: "saturday-cli-plugins"
bounded_context: ""
domain_terms: []
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: saturday-cli-plugins

## Running a command that is not a built-in dispatches to its plugin

Verifies: `saturday <name> [args...]` MUST run plugin `saturday-<name>` with `[args...]` when `<name>` is not a built-in command, connecting stdin/stdout/stderr and exiting with the plugin's exit code.

```gherkin
Scenario: Running a command that is not a built-in dispatches to its plugin
  Given A plugin named "atlas" is installed
  When The user runs `saturday atlas --help`
  Then The plugin `saturday-atlas` receives `--help` and any other arguments
  And Standard input, output and error are connected between the user and the plugin
  And saturday exits with the plugin's own exit code
```

## A registry plugin wins over a same-named PATH plugin

Verifies: Dispatch MUST look for a plugin in the registry first, then on PATH; the first match MUST win.

```gherkin
Scenario: A registry plugin wins over a same-named PATH plugin
  Given A plugin named "atlas" is registered in the plugin registry
  And A different program named `saturday-atlas` also exists on PATH
  When The user runs `saturday atlas`
  Then The registry entry runs, not the PATH program
```

## Running an unknown command reports that no plugin was found

Verifies: Given no plugin exists for `<name>`, `saturday` MUST exit 2 and print the list of installed plugins plus a `saturday plugin add` hint.

```gherkin
Scenario: Running an unknown command reports that no plugin was found
  Given No built-in command and no plugin named "bogus" exists
  When The user runs `saturday bogus`
  Then saturday exits with status 2
  And saturday prints the list of installed plugins
  And saturday prints a hint to run `saturday plugin add`
```

## A plugin cannot shadow a built-in command

Verifies: A plugin MUST NOT replace a built-in command. Given a plugin named like a built-in, `saturday` MUST run the built-in and print exactly one warning to stderr per invocation.

```gherkin
Scenario: A plugin cannot shadow a built-in command
  Given A plugin is registered with the same name as a built-in command, for example "version"
  When The user runs `saturday version`
  Then The built-in command runs, not the plugin
  And saturday prints exactly one warning to stderr for this invocation
```

## saturday doctor is a stub in slice 1

Verifies: In slice 1, `saturday doctor` MUST print `doctor is not available yet` and exit 2; it MUST implement none of slice 2's doctor behavior.

```gherkin
Scenario: saturday doctor is a stub in slice 1
  When The user runs `saturday doctor`
  Then saturday prints "doctor is not available yet"
  And saturday exits with status 2
```

## A plugin killed by a signal reports the standard signal exit code

Verifies: Given a plugin killed by a signal, `saturday` MUST exit with `128 + <signal number>`.

```gherkin
Scenario: A plugin killed by a signal reports the standard signal exit code
  Given A running plugin invoked via saturday is terminated by signal number 9
  When The plugin process ends because of that signal
  Then saturday exits with status 137 (128 + 9)
```

## The sat binary behaves exactly like saturday

Verifies: The binary installed as `sat` MUST behave exactly as `saturday` for every command.

```gherkin
Scenario: The sat binary behaves exactly like saturday
  Given The binary is installed as `sat`
  When The user runs any saturday command using `sat` instead of `saturday`
  Then The behavior and output are identical to running the same command as `saturday`
```

## saturday version reports the version and commit

Verifies: `saturday version` MUST print `saturday <semver> (<commit>)`.

```gherkin
Scenario: saturday version reports the version and commit
  When The user runs `saturday version`
  Then saturday prints "saturday <semver> (<commit>)"
```

## saturday version --json reports the same fields as JSON

Verifies: `saturday version --json` MUST print the same fields as JSON.

```gherkin
Scenario: saturday version --json reports the same fields as JSON
  When The user runs `saturday version --json`
  Then saturday prints a JSON object carrying the same version and commit fields as the plain-text form
```

## Adding a plugin registers it after validating its metadata

Verifies: `saturday plugin add <path>` MUST run `<path> __metadata`, validate the response, and write `{name, path, version, addedAt}` to the registry.

```gherkin
Scenario: Adding a plugin registers it after validating its metadata
  Given An executable plugin at a given path answers `__metadata` with a valid response
  When The user runs `saturday plugin add <path>`
  Then saturday invokes `<path> __metadata`
  And saturday writes a registry entry containing name, path, version and addedAt
```

## Plugin add rejects a metadata name that is not a valid plugin name

Verifies: The registry entry's name MUST come from metadata `name` and MUST match `^[a-z][a-z0-9-]{0,31}$`.

```gherkin
Scenario: Plugin add rejects a metadata name that is not a valid plugin name
  Given A plugin's metadata declares a name that does not match the pattern `^[a-z][a-z0-9-]{0,31}$`, for example "Atlas"
  When The user runs `saturday plugin add <path>`
  Then saturday exits with status 2
  And saturday writes nothing to the registry
```

## Plugin add refuses to overwrite an existing registry entry without --force

Verifies: Given a name already registered, `plugin add` MUST exit 2 unless `--force` is passed.

```gherkin
Scenario: Plugin add refuses to overwrite an existing registry entry without --force
  Given A plugin named "atlas" is already registered
  When The user runs `saturday plugin add <path>` for another plugin also named "atlas", without `--force`
  Then saturday exits with status 2
  And The existing registry entry is left unchanged
```

## Plugin add overwrites an existing registry entry when --force is passed

Verifies: Given a name already registered, `plugin add --force` MUST overwrite the existing entry.

```gherkin
Scenario: Plugin add overwrites an existing registry entry when --force is passed
  Given A plugin named "atlas" is already registered
  When The user runs `saturday plugin add <path> --force` for another plugin also named "atlas"
  Then saturday replaces the existing registry entry with the new one
```

## Plugin add rejects a plugin that is not executable or whose metadata is invalid

Verifies: Given a path that is not executable, metadata that is missing or invalid, or a `schemaVersion` other than 1, `plugin add` MUST exit 2 and write nothing to the registry.

```gherkin
Scenario: Plugin add rejects a plugin that is not executable or whose metadata is invalid
  Given A candidate path is not executable, or its `__metadata` response is missing, invalid, or declares a `schemaVersion` other than 1
  When The user runs `saturday plugin add <path>`
  Then saturday exits with status 2
  And saturday writes nothing to the registry
```

## The registry file is written atomically with restrictive permissions

Verifies: The registry file MUST be written atomically (temp file + rename), file mode 0600 inside a directory with mode 0700.

```gherkin
Scenario: The registry file is written atomically with restrictive permissions
  Given A plugin add or remove is in progress
  When saturday writes the registry file
  Then saturday writes to a temporary file and renames it into place
  And The registry file has mode 0600
  And The directory holding the registry file has mode 0700
```

## A corrupted registry file is reported without being overwritten

Verifies: Given a `plugins.json` that is not valid JSON, `saturday` MUST print its path and exit 2, and MUST never overwrite it.

```gherkin
Scenario: A corrupted registry file is reported without being overwritten
  Given The registry file `plugins.json` contains invalid JSON
  When The user runs any saturday command that reads the registry
  Then saturday prints the registry file's path
  And saturday exits with status 2
  And saturday never overwrites the existing registry file
```

## Plugin list shows every plugin's source, version and description

Verifies: `saturday plugin list` MUST print every plugin with its source (`registry` or `PATH`), version and description.

```gherkin
Scenario: Plugin list shows every plugin's source, version and description
  Given One or more plugins exist in the registry and/or on PATH
  When The user runs `saturday plugin list`
  Then saturday prints every plugin with its source (registry or PATH), version and description
```

## Plugin list --json prints the same fields as JSON

Verifies: `saturday plugin list --json` MUST print the same fields as JSON.

```gherkin
Scenario: Plugin list --json prints the same fields as JSON
  Given One or more plugins exist in the registry and/or on PATH
  When The user runs `saturday plugin list --json`
  Then saturday prints a JSON representation carrying the same fields as the text output
```

## Removing a registry plugin does not affect a same-named PATH binary

Verifies: `saturday plugin remove <name>` MUST remove only the registry entry for `<name>`; it MUST NOT affect a same-named PATH binary.

```gherkin
Scenario: Removing a registry plugin does not affect a same-named PATH binary
  Given A plugin named "atlas" is registered, and a separate program named `saturday-atlas` also exists on PATH
  When The user runs `saturday plugin remove atlas`
  Then The registry entry for "atlas" is removed
  And The PATH program `saturday-atlas` is unaffected and still runs when invoked
```

## A registry entry whose path no longer exists is reported as missing

Verifies: Given a registry entry whose path no longer exists, `plugin list` MUST mark it `missing`.

```gherkin
Scenario: A registry entry whose path no longer exists is reported as missing
  Given A registry entry for "atlas" points to a path that no longer exists
  When The user runs `saturday plugin list`
  Then The "atlas" entry is marked `missing`
```

## Dispatching a plugin with a missing path fails clearly

Verifies: Dispatching a plugin whose registry path no longer exists MUST exit 2 with that message.

```gherkin
Scenario: Dispatching a plugin with a missing path fails clearly
  Given A registry entry for "atlas" points to a path that no longer exists
  When The user runs `saturday atlas`
  Then saturday exits with status 2
  And saturday prints a message indicating the plugin is missing
```

## Plugin list marks a PATH entry as shadowed when the same name is also registered

Verifies: Given one name registered both in the registry and on PATH, `plugin list` MUST show both entries and mark the PATH one `shadowed`.

```gherkin
Scenario: Plugin list marks a PATH entry as shadowed when the same name is also registered
  Given A plugin named "atlas" is registered in the registry
  And A separate program named `saturday-atlas` also exists on PATH
  When The user runs `saturday plugin list`
  Then Both entries for "atlas" are shown
  And The PATH entry is marked `shadowed`
```

## A plugin answers the metadata handshake with the required fields

Verifies: A plugin MUST answer `saturday-<name> __metadata` with a JSON object carrying `schemaVersion` (1), `name`, `version`, `description`, and an optional `checks` array.

```gherkin
Scenario: A plugin answers the metadata handshake with the required fields
  Given A plugin `saturday-atlas` is invoked with `__metadata`
  When saturday reads the plugin's response
  Then The response is a JSON object carrying schemaVersion 1, name, version, description, and an optional checks array
```

## A slow metadata response times out after 2 seconds

Verifies: Every `__metadata` call `saturday` makes MUST time out after 2s.

```gherkin
Scenario: A slow metadata response times out after 2 seconds
  Given A plugin's `__metadata` response takes longer than 2 seconds to arrive
  When saturday requests metadata from that plugin
  Then saturday stops waiting after 2 seconds and treats the metadata as unavailable
```

## An oversized metadata response is capped at 64 KiB

Verifies: `saturday` MUST read at most 64 KiB of a `__metadata` response's stdout.

```gherkin
Scenario: An oversized metadata response is capped at 64 KiB
  Given A plugin's `__metadata` response exceeds 64 KiB of stdout
  When saturday requests metadata from that plugin
  Then saturday reads at most 64 KiB of the response
```

## A metadata response with an unknown field is rejected

Verifies: With `schemaVersion` 1, `saturday` MUST reject a response containing an unknown top-level key.

```gherkin
Scenario: A metadata response with an unknown field is rejected
  Given A plugin's `__metadata` response declares schemaVersion 1 but includes an unrecognized top-level key
  When saturday requests metadata from that plugin
  Then saturday rejects the response as invalid
```

## saturday help lists built-in commands and every plugin's description

Verifies: `saturday help` MUST list built-in commands and every plugin's description.

```gherkin
Scenario: saturday help lists built-in commands and every plugin's description
  Given One or more plugins are installed
  When The user runs `saturday help`
  Then Every built-in command is listed
  And Every plugin's description is listed
```

## A plugin that never answers metadata is listed as no metadata but still runs

Verifies: A plugin that does not answer `__metadata` within 2s MUST be listed as `no metadata` and MUST still dispatch.

```gherkin
Scenario: A plugin that never answers metadata is listed as no metadata but still runs
  Given A plugin does not answer `__metadata` within 2 seconds
  When The user runs `saturday help`, then dispatches the plugin directly
  Then The plugin is listed as `no metadata` in the help output
  And The plugin still dispatches normally when invoked directly
```

## A PATH plugin with an unknown schemaVersion is listed as incompatible but still runs

Verifies: A PATH plugin with an unknown `schemaVersion` MUST be listed as `incompatible` and MUST still dispatch.

```gherkin
Scenario: A PATH plugin with an unknown schemaVersion is listed as incompatible but still runs
  Given A PATH plugin's metadata declares a schemaVersion other than 1
  When The user runs `saturday help`, then dispatches the plugin directly
  Then The plugin is listed as `incompatible` in the help output
  And The plugin still dispatches normally when invoked directly
```

## saturday-atlas answers __metadata with exactly one JSON object reflecting its own package version

Verifies: `saturday-atlas __metadata` MUST print exactly one JSON object on stdout, with `version` read from `packages/saturday-atlas/package.json`, print nothing else, and exit 0.

```gherkin
Scenario: saturday-atlas answers __metadata with exactly one JSON object reflecting its own package version
  Given saturday-atlas's version in packages/saturday-atlas/package.json is known
  When `saturday-atlas __metadata` is run
  Then Exactly one JSON object is printed to stdout
  And The `version` field matches the package's package.json version
  And Nothing else is printed
  And The process exits with status 0
```

## saturday dispatches only from the registry or PATH, never another folder

Verifies: `saturday` MUST run only plugins found on PATH or in the registry; it MUST NOT scan any other folder.

```gherkin
Scenario: saturday dispatches only from the registry or PATH, never another folder
  Given A plugin-like executable exists in a folder that is neither the registry nor on PATH
  When The user runs a command matching that executable's name
  Then saturday does not find or run that executable
  And saturday reports no plugin found, the same as for any other unknown command
```

## The metadata handshake never reveals a credential's value

Verifies: Nothing `saturday` or `saturday-atlas`'s `__metadata` handshake does may print, log, or write a credential's value.

```gherkin
Scenario: The metadata handshake never reveals a credential's value
  Given A credential is present in the environment during a `__metadata` call
  When saturday performs the metadata handshake with any plugin, including saturday-atlas
  Then No credential value is printed, logged, or written by saturday or the plugin during the handshake
```

## saturday's own metadata calls are time-bounded, but a dispatched plugin is not

Verifies: Every external command `saturday` starts for itself (a `__metadata` call) MUST have a timeout of at most 2s. A dispatched plugin MUST run without a timeout imposed by `saturday`.

```gherkin
Scenario: saturday's own metadata calls are time-bounded, but a dispatched plugin is not
  Given A plugin is dispatched directly, not via a metadata call
  When The plugin runs for longer than 2 seconds
  Then saturday does not impose a timeout on the dispatched plugin
  And Only saturday's own `__metadata` calls are bounded to at most 2 seconds
```

## The Go CLI app is a plain directory, not a submodule, and has no package.json

Verifies: `git ls-files -s apps/saturday-go-cli` MUST show no mode `160000` entry after this change, and the module MUST have no `package.json`.

```gherkin
Scenario: The Go CLI app is a plain directory, not a submodule, and has no package.json
  Given apps/saturday-go-cli has been restructured into this repository
  When Someone inspects the repository's tracked files
  Then `git ls-files -s apps/saturday-go-cli` shows no mode 160000 entry
  And The directory contains no package.json
```

## The Go CLI module declares the required Go toolchain version

Verifies: `apps/saturday-go-cli/go.mod` MUST declare `go 1.26`.

```gherkin
Scenario: The Go CLI module declares the required Go toolchain version
  Given apps/saturday-go-cli/go.mod exists
  When Someone inspects go.mod
  Then go.mod declares `go 1.26`
```

## make build produces the cross-compiled binaries

Verifies: `make build` MUST write `dist/saturday-{darwin-arm64,darwin-amd64,linux-amd64}` with `CGO_ENABLED=0`.

```gherkin
Scenario: make build produces the cross-compiled binaries
  Given The Go CLI source is present
  When Someone runs `make build`
  Then dist/saturday-darwin-arm64, dist/saturday-darwin-amd64 and dist/saturday-linux-amd64 are written
  And Each binary is built with CGO_ENABLED=0
```

## make install places the binary and the sat link

Verifies: `make install PREFIX=...` MUST copy `saturday` to `$PREFIX/bin` and link `sat` to it.

```gherkin
Scenario: make install places the binary and the sat link
  Given The Go CLI binary has been built
  When Someone runs `make install PREFIX=<dir>`
  Then `saturday` is copied to `<dir>/bin`
  And `sat` is linked to the installed `saturday` binary
```

## CI gains a pinned go-cli job flagged as an approval gate

Verifies: `.github/workflows/packages.yml` MUST gain a `go-cli` job, pinned per `iac-conventions.md`, running `go test ./...` and `golangci-lint run`; this job is Approval Gate #7.

```gherkin
Scenario: CI gains a pinned go-cli job flagged as an approval gate
  Given .github/workflows/packages.yml is updated for this feature
  When Someone inspects the workflow
  Then A `go-cli` job exists, pinned per iac-conventions.md
  And The job runs `go test ./...` and `golangci-lint run`
  And The job is flagged as Approval Gate #7 awaiting explicit human approval
```

## The Go CLI test suite and linter pass without Node, Docker or network access

Verifies: `go test ./...` and `golangci-lint run` MUST pass in `apps/saturday-go-cli`; no test may need Node, Docker, or a network call.

```gherkin
Scenario: The Go CLI test suite and linter pass without Node, Docker or network access
  Given apps/saturday-go-cli is built
  When Someone runs `go test ./...` and `golangci-lint run` in apps/saturday-go-cli
  Then Both commands pass
  And No test requires Node, Docker, or a network call
```

## Installing Atlas as a plugin and dispatching it succeeds end to end

Verifies: Given a temporary `SATURDAY_HOME`, running `saturday plugin add packages/saturday-atlas/dist/cli.js` then `saturday atlas --help` MUST run Atlas; this transcript MUST be shown in the QA report.

```gherkin
Scenario: Installing Atlas as a plugin and dispatching it succeeds end to end
  Given A temporary SATURDAY_HOME is configured
  When The user runs `saturday plugin add packages/saturday-atlas/dist/cli.js`
  And The user then runs `saturday atlas --help`
  Then Atlas runs and produces its own help output
  And The transcript of both commands is recorded in qa-report.md
```

## New Go code meets the complexity and coverage bars

Verifies: Every function in the new Go code MUST stay under cyclomatic complexity 7, and lines this feature adds or modifies MUST carry at least 85% test coverage.

```gherkin
Scenario: New Go code meets the complexity and coverage bars
  Given The new Go code for this feature exists
  When Coverage and complexity are measured for changed lines
  Then Every function stays under cyclomatic complexity 7
  And Lines this feature adds or modifies carry at least 85% test coverage
```

## The Atlas metadata change adds no dependency and leaves the lockfile untouched

Verifies: The `__metadata` change to `packages/saturday-atlas/src/cli.ts` MUST add no dependency; `pnpm-lock.yaml` MUST stay byte-for-byte unchanged.

```gherkin
Scenario: The Atlas metadata change adds no dependency and leaves the lockfile untouched
  Given packages/saturday-atlas/src/cli.ts gains the `__metadata` subcommand
  When Someone compares pnpm-lock.yaml before and after the change
  Then pnpm-lock.yaml is byte-for-byte unchanged
  And No new dependency was added
```

## make demo-check records every slice-1 command when vhs is installed

Verifies: Given vhs is installed, `make demo-check` MUST run a VHS tape for every slice-1 command and exit 0.

```gherkin
Scenario: make demo-check records every slice-1 command when vhs is installed
  Given vhs is installed on the machine
  When Someone runs `make demo-check`
  Then A VHS tape runs for every slice-1 command
  And `make demo-check` exits 0
```

## make demo-check skips gracefully when vhs is missing

Verifies: Given vhs is not installed, `make demo-check` MUST print that vhs is missing and exit 0 without failing the build or the CI job.

```gherkin
Scenario: make demo-check skips gracefully when vhs is missing
  Given vhs is not installed on the machine
  When Someone runs `make demo-check`
  Then make demo-check prints that vhs is missing
  And make demo-check exits 0 without failing the build or CI job
```

## Demo recordings never appear inside the repository

Verifies: `make demo-check` MUST write every recording to a directory outside the repository; it MUST NOT leave a GIF or cast file for git to see.

```gherkin
Scenario: Demo recordings never appear inside the repository
  Given vhs is installed and `make demo-check` runs
  When The recordings are written
  Then Every recording is written to a directory outside the repository
  And No GIF or cast file appears in `git status`
```

## VHS tapes cover every slice-1 command

Verifies: VHS tape files MUST cover `saturday help`, `saturday version`, `saturday plugin add`, `saturday plugin list`, `saturday plugin remove`, and `saturday doctor`.

```gherkin
Scenario: VHS tapes cover every slice-1 command
  Given The VHS tape files for this feature exist
  When Someone inspects the set of tapes
  Then Tapes exist covering saturday help, saturday version, saturday plugin add, saturday plugin list, saturday plugin remove, and saturday doctor
```

## A VHS recording never shows a credential

Verifies: A VHS recording MUST NOT show a credential, matching the rule in `docs/recording-demos.md`.

```gherkin
Scenario: A VHS recording never shows a credential
  Given A VHS tape runs a slice-1 command
  When The recording is produced
  Then No credential appears in the recording, per docs/recording-demos.md
```

## The QA report states whether vhs was installed and whether demo-check ran

Verifies: The QA report MUST state whether vhs was installed and whether `make demo-check` ran or was skipped.

```gherkin
Scenario: The QA report states whether vhs was installed and whether demo-check ran
  Given make demo-check has been run or skipped during QA
  When qa-report.md is written
  Then qa-report.md states whether vhs was installed
  And qa-report.md states whether make demo-check ran or was skipped
```
