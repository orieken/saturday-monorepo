---
feature: "saturday-cli-plugins"
bounded_context: "Saturday CLI (Plugin Runtime)"
domain_terms: ["Plugin", "Registry", "Metadata", "Fitness Function", "Approval Gate"]
files_touched: ["apps/saturday-go-cli/", "apps/saturday-go-cli/Makefile", "apps/saturday-go-cli/demos/", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/README.md", ".github/workflows/packages.yml", "docs/recording-demos.md", "DOMAIN_DICTIONARY.md"]
issue_refs: ["intake/saturday-cli-plugins (slice 1 of features/saturday-cli.md)"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: saturday-cli-plugins

## Summary

Replace the empty apps/saturday-go-cli gitlink with a real Go module that builds saturday (and its alias sat), a thin dispatcher modeled on git <verb>/git-<verb>. An unrecognized subcommand runs saturday-<name>, found first in the registry (~/.saturday/plugins.json, overridable via SATURDAY_HOME) and then on PATH, with stdio connected and its exit code mirrored. saturday plugin add/list/remove registers and inspects plugin binaries through a __metadata JSON handshake that saturday-atlas must answer. This is slice 1 only: doctor ships as a two-line stub ("doctor is not available yet", exit 2), and run/the TUI/--fix/network installs/Windows support stay out of scope. The CLI is built on Charm v2 (fang for commands, lipgloss for formatted output) per the pinned spec, and its new CI job is gated behind Approval Gate #7. A 2027-01-01 addendum to the order pulls one piece of the spec's 'Later' slice forward: record a VHS-based terminal demo of every slice-1 command now, through a new make demo-check target that skips cleanly when vhs is absent and never commits recorded media.

### Acceptance Criteria

- `saturday <name> [args...]` MUST run plugin `saturday-<name>` with `[args...]` when `<name>` is not a built-in command, connecting stdin/stdout/stderr and exiting with the plugin's exit code.
- Dispatch MUST look for a plugin in the registry first, then on PATH; the first match MUST win.
- Given no plugin exists for `<name>`, `saturday` MUST exit 2 and print the list of installed plugins plus a `saturday plugin add` hint.
- A plugin MUST NOT replace a built-in command. Given a plugin named like a built-in, `saturday` MUST run the built-in and print exactly one warning to stderr per invocation.
- In slice 1, `saturday doctor` MUST print `doctor is not available yet` and exit 2; it MUST implement none of slice 2's doctor behavior.
- Given a plugin killed by a signal, `saturday` MUST exit with `128 + <signal number>`.
- The binary installed as `sat` MUST behave exactly as `saturday` for every command.
- `saturday version` MUST print `saturday <semver> (<commit>)`; `saturday version --json` MUST print the same fields as JSON.
  - Example: saturday version  →  saturday 0.1.0 (a1b2c3d)
- `saturday plugin add <path>` MUST run `<path> __metadata`, validate the response, and write `{name, path, version, addedAt}` to the registry.
- The registry entry's name MUST come from metadata `name` and MUST match `^[a-z][a-z0-9-]{0,31}$`. Given a name already registered, `plugin add` MUST exit 2 unless `--force` is passed.
  - Example: 'atlas' matches; 'Atlas', '1atlas', '' do not
- Given a path that is not executable, metadata that is missing or invalid, or a `schemaVersion` other than 1, `plugin add` MUST exit 2 and write nothing to the registry.
- The registry file MUST be written atomically (temp file + rename), file mode 0600 inside a directory with mode 0700.
- Given a `plugins.json` that is not valid JSON, `saturday` MUST print its path and exit 2, and MUST never overwrite it.
- `saturday plugin list` MUST print every plugin with its source (`registry` or `PATH`), version and description; `--json` MUST print the same fields as JSON.
- `saturday plugin remove <name>` MUST remove only the registry entry for `<name>`; it MUST NOT affect a same-named PATH binary.
- Given a registry entry whose path no longer exists, `plugin list` MUST mark it `missing`, and dispatching that plugin MUST exit 2 with that message.
- Given one name registered both in the registry and on PATH, `plugin list` MUST show both entries and mark the PATH one `shadowed`.
- A plugin MUST answer `saturday-<name> __metadata` with a JSON object carrying `schemaVersion` (1), `name`, `version`, `description`, and an optional `checks` array.
  - Example: {"schemaVersion":1,"name":"atlas","version":"0.0.1","description":"..."}
- Every `__metadata` call `saturday` makes MUST time out after 2s and MUST read at most 64 KiB of stdout; with `schemaVersion` 1, `saturday` MUST reject a response containing an unknown top-level key.
- `saturday help` MUST list built-in commands and every plugin's description. A plugin that does not answer `__metadata` within 2s MUST be listed as `no metadata` and MUST still dispatch. A PATH plugin with an unknown `schemaVersion` MUST be listed as `incompatible` and MUST still dispatch.
- `saturday-atlas __metadata` MUST print exactly one JSON object on stdout, with `version` read from `packages/saturday-atlas/package.json`, print nothing else, and exit 0; a vitest test MUST cover this. The Atlas README MUST document registration.
- `saturday` MUST run only plugins found on PATH or in the registry; it MUST NOT scan any other folder.
- Nothing `saturday` or `saturday-atlas`'s `__metadata` handshake does may print, log, or write a credential's value.
- Every external command `saturday` starts for itself (a `__metadata` call) MUST have a timeout of at most 2s. A dispatched plugin MUST run without a timeout imposed by `saturday`.
- `git ls-files -s apps/saturday-go-cli` MUST show no mode `160000` entry after this change, and the module MUST have no `package.json`.
- `apps/saturday-go-cli/go.mod` MUST declare `go 1.26`.
- `make build` MUST write `dist/saturday-{darwin-arm64,darwin-amd64,linux-amd64}` with `CGO_ENABLED=0`. `make install PREFIX=...` MUST copy `saturday` to `$PREFIX/bin` and link `sat` to it.
- `.github/workflows/packages.yml` MUST gain a `go-cli` job, pinned per `iac-conventions.md`, running `go test ./...` and `golangci-lint run`; this job is Approval Gate #7.
- `go test ./...` and `golangci-lint run` MUST pass in `apps/saturday-go-cli`; no test may need Node, Docker, or a network call.
- Given a temporary `SATURDAY_HOME`, running `saturday plugin add packages/saturday-atlas/dist/cli.js` then `saturday atlas --help` MUST run Atlas; this transcript MUST be shown in the QA report.
- Every function in the new Go code MUST stay under cyclomatic complexity 7, and lines this feature adds or modifies MUST carry at least 85% test coverage.
- The `__metadata` change to `packages/saturday-atlas/src/cli.ts` MUST add no dependency; `pnpm-lock.yaml` MUST stay byte-for-byte unchanged.
- Given vhs is installed, `make demo-check` MUST run a VHS tape for every slice-1 command and exit 0.
- Given vhs is not installed, `make demo-check` MUST print that vhs is missing and exit 0 without failing the build or the CI job.
- `make demo-check` MUST write every recording to a directory outside the repository; it MUST NOT leave a GIF or cast file for git to see.
- VHS tape files MUST cover `saturday help`, `saturday version`, `saturday plugin add`, `saturday plugin list`, `saturday plugin remove`, and `saturday doctor`.
- A VHS recording MUST NOT show a credential, matching the rule in `docs/recording-demos.md`.
- The QA report MUST state whether vhs was installed and whether `make demo-check` ran or was skipped.

### Non-Functional Requirements

- **performance**: Dispatching a command to a plugin MUST add less than 50ms of overhead before the plugin process starts, proven by a Go benchmark against a no-op fake plugin. `saturday` MUST read a plugin's metadata only for `help`, `plugin`, and `doctor` — never for an ordinary dispatch. (dispatch overhead before plugin start 50ms)
- **security**: Every `__metadata` call `saturday` makes for itself MUST time out, so a hung or malicious plugin cannot block the CLI. (metadata handshake timeout 2s)
- **security**: Every `__metadata` call MUST cap how much of the plugin's stdout `saturday` reads, so an oversized response cannot exhaust memory. (metadata handshake stdout read cap 64KiB)
- **security**: A dispatched plugin MUST run without any timeout or output cap imposed by `saturday` — those limits apply only to the metadata handshake `saturday` makes for itself, never to the user's chosen command.
- **security**: The registry file `~/.saturday/plugins.json` MUST be written atomically (temp file and rename), with file mode 0600 inside a directory with mode 0700, since it records paths `saturday` will later execute.
- **security**: Nothing `saturday` or the `__metadata` handshake does may print, log, or write a credential's value; the registry and every plugin's metadata are untrusted input and MUST be parsed as data, never executed as instructions.
- **security**: A VHS demo recording of the Go CLI MUST follow `docs/recording-demos.md`'s credential-safety rule and MUST NOT be committed to the repository for this feature.
- **other**: `go.mod` MUST declare `go 1.26`, the minimum version the pinned Charm v2 modules need.
- **other**: Go code in `apps/saturday-go-cli` MUST follow `.claude/rules/go-conventions.md`: `cmd/saturday`/`internal/` layout, table-driven tests with `testify`, and a clean `golangci-lint run`. No test may need Docker, Node, or a network call.
- **other**: Per-function cyclomatic complexity in the new Go code MUST stay under the framework-wide budget. (cyclomatic complexity per function 7count)
- **other**: Lines this feature adds or modifies in Go MUST carry at least the framework-wide coverage floor. (changed-line test coverage 85percent)

## Proposed Fitness Functions

- **Per-function cyclomatic complexity stays under 7 in apps/saturday-go-cli**
  - **Verification**: golangci-lint (gocyclo/cyclop rule) run inside the new go-cli CI job
  - **Owner**: Architect
- **Changed Go lines carry >=85% test coverage**
  - **Verification**: go test ./... -coverprofile plus a coverage-diff check in the go-cli CI job
  - **Owner**: DevOps
- **apps/saturday-go-cli carries no gitlink (mode 160000)**
  - **Verification**: A `git ls-files -s apps/saturday-go-cli` check with no `160000` line, run in CI or as a pre-merge script
  - **Owner**: DevOps
- **Dispatch overhead stays under 50ms before a plugin starts**
  - **Verification**: `go test -bench=.` benchmark against a no-op fake plugin, checked in CI
  - **Owner**: Architect
- **The metadata handshake enforces its 2s timeout and 64 KiB read cap**
  - **Verification**: Go unit test with a fake plugin that sleeps past 2s and one that writes over 64 KiB, asserting saturday times out / truncates rather than hanging or OOMing
  - **Owner**: Architect
- **The Atlas __metadata change adds no dependency**
  - **Verification**: `git diff --exit-code pnpm-lock.yaml` in CI
  - **Owner**: DevOps
- **Registry file/directory permissions (0600/0700) are enforced on every write**
  - **Verification**: Go unit test asserting `os.Stat` mode bits immediately after `plugin add`
  - **Owner**: Architect
- **make demo-check runs every VHS tape when vhs is present and skips cleanly when it is absent**
  - **Verification**: Local/QA-stage run of `make demo-check`, exit code 0 checked in both paths and recorded in qa-report.md; not wired into the go-cli CI job since vhs is not guaranteed on CI runners
  - **Owner**: DevOps

## Out of Scope

- doctor's core checks, plugin-declared checks, and --for/--json doctor flags (slice 2) — slice 1 ships only the `doctor is not available yet` stub.
- __metadata for saturday-k6 (apps/saturday-node-cli).
- saturday run and the TUI (bubbletea/bubbles/huh).
- --fix that runs fixes automatically.
- Installing or updating plugins from a network source.
- Windows support.
- Publishing releases.
- Committing recorded demo media (GIF or cast) to the repository for this feature — the order's AC forbids it.
- Extending or modifying the record-demo skill (.claude/skills/record-demo/SKILL.md) for Go CLI VHS demos — not in this order's scope paths; flagged as a follow-up.
- A full VHS-recorded demo of saturday run/the TUI — that stays the spec's 'Later' slice; this order only pulls forward the slice-1 command surface.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Saturday CLI (Plugin Runtime)
- **Context Crossings**: Saturday Atlas (packages/saturday-atlas) — must answer the __metadata handshake this context defines., CI/CD Packages workflow (.github/workflows/packages.yml) — gains the go-cli job and Approval Gate #7., Demo/documentation tooling (docs/recording-demos.md) — gains a Go CLI VHS section describing a recording process distinct from the existing asciinema/Playwright one.

### Domain Events (Event Storming Lite)

- **Commands**: AddPlugin, ListPlugins, RemovePlugin, DispatchPluginCommand, RequestPluginMetadata
- **Events Produced**: PluginRegistered, PluginRegistrationRejected, PluginRemoved, PluginDispatched, MetadataHandshakeCompleted, MetadataHandshakeFailed
- **Owning Aggregates**: PluginRegistry
- **Read Models / Projections**: PluginList (saturday plugin list output), HelpListing (saturday help output)

### Affected Components

- `apps/saturday-go-cli/` — Gitlink removed and replaced with the new Go module root (go.mod, cmd/saturday, internal/, Makefile).
- `apps/saturday-go-cli/Makefile` — Gains a demo-check target that runs VHS tapes when vhs is present and skips cleanly otherwise, writing recordings outside the repo.
- `apps/saturday-go-cli/demos/` — New directory holding VHS tape files for every slice-1 command (help, version, plugin add/list/remove, doctor).
- `packages/saturday-atlas/src/cli.ts` — Gains the __metadata subcommand that answers the plugin handshake with schemaVersion, name, version (from package.json), and description.
- `packages/saturday-atlas/tests/cli.test.ts` — Gains (or a sibling test file gains) the vitest test proving __metadata prints exactly one JSON object and exits 0.
- `packages/saturday-atlas/README.md` — Documents the saturday plugin add registration steps the AC requires.
- `.github/workflows/packages.yml` — Gains the new go-cli job (Approval Gate #7) running go test ./... and golangci-lint run for the new module.
- `docs/recording-demos.md` — Gains a new section documenting VHS tape recording for the Go CLI's slice-1 commands and the no-commit exception this order's AC requires.
- `DOMAIN_DICTIONARY.md` — Needs a new product-domain section for Plugin/Registry/Metadata/Check/Status/Need/Purpose/Fix per the DDD Ubiquitous Language rule (tech-writer task).

### Data Model Changes

None

### API Changes

None

### New Dependencies

- charm.land/fang/v2 (Go — command/help/error framework, pinned per spec)
- charm.land/lipgloss/v2 (Go — doctor/plugin list output formatting, pinned per spec)
- github.com/stretchr/testify (Go — table-driven unit test assertions, per go-conventions.md)
- vhs (Charm, external binary — demo recording only; a check-for-presence dependency, never installed automatically by saturday, CI, or demo-check)

## Task List

None

### Developer Tasks

1. Remove the apps/saturday-go-cli gitlink (mode 160000) and initialize an ordinary Go module directory in its place.
2. Create apps/saturday-go-cli/go.mod declaring go 1.26 with pinned requires on charm.land/fang/v2 and charm.land/lipgloss/v2.
3. Add apps/saturday-go-cli/cmd/saturday/main.go wiring a fang-based root command that delegates to internal/dispatch.
4. Implement internal/dispatch: match built-ins first, dispatch plugins via registry then PATH, mirror exit codes (or 128+signal), warn once on built-in name collisions, and exit 2 with a hint when nothing matches.
5. Implement internal/registry: atomic read/write of plugins.json (temp file + rename), directory mode 0700, file mode 0600, reject invalid JSON without overwriting it, resolve symlinks to an absolute path on add.
6. Implement internal/metadata: invoke <path> __metadata with a 2s timeout and 64 KiB stdout cap, validate schemaVersion and name pattern, classify failures as no metadata or incompatible.
7. Implement saturday plugin add/list/remove: --force handling, shadowed/missing markers, --json output.
8. Implement saturday help (built-ins plus every discoverable plugin's description) and saturday version (with --json).
9. Wire sat as a second installed name behaving identically to saturday (architect to confirm symlink-at-install vs argv[0] dispatch — see Open Questions).
10. Add apps/saturday-go-cli/Makefile targets build (writes dist/saturday-{darwin-arm64,darwin-amd64,linux-amd64}, CGO_ENABLED=0) and install PREFIX=... (copies saturday, links sat).
11. Add table-driven Go unit tests (testify) for dispatch, registry, and metadata, using fake plugin binaries and a temporary SATURDAY_HOME; no test may need Docker, Node, or a network call.
12. Add a Go benchmark proving dispatch overhead stays under 50ms against a no-op fake plugin.
13. Add the __metadata subcommand to packages/saturday-atlas/src/cli.ts: prints exactly one JSON object to stdout, nothing else, exits 0, adds no new dependency.
14. Update packages/saturday-atlas/README.md with the registration steps: pnpm --filter @orieken/saturday-atlas build, then saturday plugin add packages/saturday-atlas/dist/cli.js.
15. Add VHS tape files under apps/saturday-go-cli/demos/ covering saturday help, saturday version, saturday plugin add, saturday plugin list, saturday plugin remove, and saturday doctor, each run against a throwaway SATURDAY_HOME and a fake plugin binary so no credential or private data appears.
16. Add a demo-check target to apps/saturday-go-cli/Makefile: check `command -v vhs`, skip with a clear message and exit 0 when absent, otherwise run every tape writing its recording to a temporary directory outside the repository and fail if any tape errors.

### QA Tasks

1. Extend packages/saturday-atlas/tests/cli.test.ts (or add a sibling test file) asserting __metadata prints exactly one JSON object matching the handshake schema, reads version from package.json, prints nothing else, and exits 0.
2. Write Go table-driven tests covering every Dispatch, Registry, Metadata, and Safety acceptance criterion, including the three slice-1 edge cases (registry-vs-PATH shadowing, unknown-schemaVersion PATH plugin, no-metadata PATH plugin).
3. Run the order's required smoke test — in a temporary SATURDAY_HOME, saturday plugin add packages/saturday-atlas/dist/cli.js then saturday atlas --help — and record the transcript in qa-report.md.
4. Verify go test ./... and golangci-lint run pass in apps/saturday-go-cli with no test requiring Node, Docker, or network access.
5. Measure and report changed-line coverage (>=85%) and per-function cyclomatic complexity (<7) for the new Go code.
6. Confirm pnpm-lock.yaml is byte-for-byte unchanged after the Atlas __metadata change.
7. Run make demo-check and record in qa-report.md whether vhs was installed, whether the check ran or was skipped, and confirm no GIF or cast file appears in git status.

### Tech Writer Tasks

1. Add a "Product Domain: Saturday CLI (Plugin Runner)" section to DOMAIN_DICTIONARY.md defining Plugin, Registry, Metadata, Check, Status, Need, Purpose, and Fix exactly as the spec's Domain Language table states.
2. Write apps/saturday-go-cli/README.md documenting installation (make build, make install PREFIX=...), the saturday <name> dispatch model, plugin registration, and the __metadata handshake contract.
3. Verify packages/saturday-atlas/README.md's new registration-steps wording matches the shipped behavior exactly.
4. Record the spec's four pinned Decisions (Go module location, Charm stack choice, plugin/registry model, gitlink replacement) as an ADR or decision note under docs/features/saturday-cli-plugins/.
5. Add a "Go CLI (VHS)" section to docs/recording-demos.md documenting the tape files, the make demo-check target, and why recordings are not committed for this feature — an explicit, stated exception to the page's existing commit rule.

### DevOps Tasks

1. Add the go-cli job to .github/workflows/packages.yml: working-directory apps/saturday-go-cli, actions/setup-go and golangci-lint pinned by version, every action pinned by commit SHA, permissions: contents: read, running go test ./... and golangci-lint run.
2. Flag the go-cli job as Approval Gate #7 (Wiring a New Fitness Function) in the PR description and wait for Oscar's explicit approval — do not treat a green run as approval.
3. Confirm the new job runs independently of the existing build-and-test/publish jobs with no unintended needs: coupling.

## Edge Cases and Risks

- A plugin named the same in both the registry and on PATH.: The registry entry wins for dispatch; plugin list shows both entries and marks the PATH one shadowed.
- A PATH plugin prints metadata with an unknown schemaVersion.: saturday help/plugin list mark it incompatible and it still dispatches; plugin add rejects it outright (exit 2, nothing written).
- apps/saturday-node-cli installs saturday-k6 on PATH, which has no __metadata handshake.: It shows as plugin k6 with status no metadata in help/plugin list, and still dispatches normally — no __metadata work is done for saturday-k6 in this slice.
- vhs is not installed on the machine running make demo-check.: demo-check exits 0 with a skip message; qa-engineer states this in qa-report.md rather than treating it as a failure.
- A VHS tape's recorded output would otherwise land inside the repo working tree.: demo-check writes recordings to a temporary directory created outside the repo (e.g. via mktemp -d), so nothing shows in git status and nothing needs a .gitignore entry.

## Definition of Done

- Every slice-1 acceptance criterion above is implemented and covered by a passing test.
- git ls-files -s apps/saturday-go-cli shows no mode 160000 entry.
- go test ./... and golangci-lint run pass in apps/saturday-go-cli; no test needs Node, Docker, or a network.
- The saturday plugin add + saturday atlas --help smoke test passes and is recorded in qa-report.md.
- Changed Go lines carry >=85% test coverage and every function stays under cyclomatic complexity 7.
- packages/saturday-atlas's pnpm-lock.yaml is unchanged; no new dependency was added for the __metadata subcommand.
- The go-cli CI job exists in .github/workflows/packages.yml, is pinned per iac-conventions.md, and is flagged in the PR as Approval Gate #7 awaiting Oscar's explicit approval.
- DOMAIN_DICTIONARY.md carries the new Saturday CLI product-domain terms.
- No doctor logic, run, TUI, --fix, network plugin install, or Windows support was added beyond the required stub — the slice-1/Out-of-Scope boundary is respected.
- make demo-check passes when vhs is installed, and qa-report.md states clearly when it is skipped because vhs is missing.
- No demo recording (GIF, cast, or otherwise) is committed to the repository.
