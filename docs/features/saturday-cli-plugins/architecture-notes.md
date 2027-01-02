---
feature: "saturday-cli-plugins"
bounded_context: "Saturday CLI (Plugin Runtime)"
domain_terms: ["Plugin", "Registry", "Metadata", "Built-in Command", "Dispatch", "Check", "Status"]
files_touched: ["apps/saturday-go-cli/internal/domain", "apps/saturday-go-cli/internal/dispatch", "apps/saturday-go-cli/internal/registry", "apps/saturday-go-cli/internal/metadata", "apps/saturday-go-cli/internal/render", "apps/saturday-go-cli/cmd/saturday", "apps/saturday-go-cli/internal/testsupport", "packages/saturday-atlas/src/cli.ts", "apps/saturday-go-cli/demos/", "apps/saturday-go-cli/scripts/demo-check.sh"]
issue_refs: ["saturday-cli-plugins"]
linked_adrs: []
linked_kis: []
---

# Architecture Notes: saturday-cli-plugins

## Structural Decisions

### Declare `module saturday/cli` in apps/saturday-go-cli/go.mod (go 1.26), matching apps/console's in-repo-only module-path convention rather than saturday-mcp's externally-importable path.
- **Rationale**: This app is a CLI binary, not a library any other module imports, so a short in-repo path is sufficient and consistent with the only other comparable Go app in this monorepo. saturday-mcp's VCS-accurate path exists because it is released standalone via goreleaser; this module has no release-tag workflow in slice 1.
- **Trade-offs**:
  - If this module is ever extracted or published independently, the module path must change across every import — acceptable since nothing imports it as a library today.
- **Fitness Function**: go.mod module path stays `saturday/cli`, go directive stays `1.26` — verified by go-cli CI job step reading go.mod
### Layer apps/saturday-go-cli as Entities -> Use Cases -> Adapters -> Frameworks: internal/domain (entities), internal/dispatch (use cases, defines PluginResolver/MetadataFetcher), internal/registry + internal/metadata (adapters), internal/render (presentation adapter), cmd/saturday (frameworks/DI glue only).
- **Rationale**: Mirrors go-conventions.md's mandatory layering at the granularity this CLI needs: dispatch owns the interfaces it depends on and never imports internal/registry or internal/metadata directly; internal/domain has zero dependencies on anything else in the module. Confirmed by direct inspection of the already-implemented code: internal/domain imports only `time`/`encoding/json` (stdlib), internal/dispatch imports only `saturday/cli/internal/domain`.
- **Trade-offs**:
  - Six packages for a slice-1 feature is more structure than a single main.go would need, but matches the framework-wide Clean Architecture rule and gives the metadata contract a stable home before a second plugin or slice 2's doctor checks arrive.
- **Fitness Function**: internal/domain imports no other internal/* package and no os/exec; internal/dispatch imports neither internal/registry nor internal/metadata directly — verified by golangci-lint depguard rules in apps/saturday-go-cli/.golangci.yml (domain-has-no-internal-dependencies, dispatch-never-imports-its-adapters-directly), run in the go-cli CI job
### Pin the `__metadata` wire contract as `internal/domain.PluginMetadata{SchemaVersion, Name, Version, Description, Checks json.RawMessage}` decoded with DisallowUnknownFields, plus `internal/domain.ValidateMetadata` enforcing SchemaVersion==1 and the name pattern. Checks stays opaque/unvalidated in slice 1.
- **Rationale**: This shape is the cross-cutting contract every future plugin (Atlas now, later saturday-k6 and slice-2 doctor checks) must satisfy. Owning it once in internal/domain means a future schemaVersion bump touches one file, and DisallowUnknownFields gives the unknown-key rejection for free.
- **Trade-offs**:
  - A future schemaVersion 2 needs a second typed struct and an explicit version switch.
- **Fitness Function**: ValidateMetadata accepts the AC's example payload and rejects schemaVersion 2, an unknown top-level key, and each invalid name example — verified by Table-driven Go unit tests in internal/domain (testify)
### `sat` is a build-time symlink to the `saturday` binary, created by `make install`. No argv[0] inspection in Go code.
- **Rationale**: Resolves the analyst's open question. The AC's wording for make install ('links sat to it') already specifies a filesystem symlink, and a single binary with no argv[0] branching is the fewest-elements option.
- **Trade-offs**:
  - A future slice wanting sat-specific behavior would need argv[0] branching later; not needed now.
- **Fitness Function**: After `make install PREFIX=<tmp>`, `<tmp>/bin/sat` is a symlink resolving to `<tmp>/bin/saturday` — verified by Makefile-level readlink assertion step in the go-cli CI job, separate from go test
### internal/dispatch performs the unconstrained plugin run (stdio passthrough, exit/signal mapping) directly via os/exec, with no PluginRunner interface — a deliberate, named exception to 'define interfaces in the use-case layer, implement in adapters.'
- **Rationale**: There is exactly one implementation, and the NFRs explicitly forbid any CLI-imposed timeout or output cap on this path, so there is nothing to swap or fake. An interface here for a single never-mocked call would be Premature Generalization.
- **Trade-offs**:
  - If a second execution strategy is ever needed, this call site becomes the one to extract into an interface — not before.
- **Fitness Function**: A signal-killed fake plugin causes saturday to exit 128+<signal>; a normally-exiting fake plugin's exit code is mirrored exactly — verified by Go tests in internal/dispatch against a fake plugin binary built via internal/testsupport.BuildFakePlugin
### internal/metadata is a separate adapter from internal/dispatch's unconstrained run, implementing dispatch.MetadataFetcher for the constrained `<path> __metadata` handshake only (2s timeout via context.WithTimeout, 64KiB cap via io.LimitReader).
- **Rationale**: Unlike decision 5, this call site genuinely needs interface-level fakeability: help/plugin-list/doctor call it independently of any real dispatch, and its timeout/cap behavior needs tests that don't spend real wall-clock time.
- **Fitness Function**: Fetch times out at 2s against a fake plugin that sleeps 3s, and truncates/rejects a fake plugin that writes >64KiB — verified by Go unit tests in internal/metadata using FAKE_SLEEP_MS / FAKE_OUTPUT_SIZE on the shared fake plugin
### internal/registry owns both the persisted plugins.json store and PATH discovery in one adapter, exposing Resolve() and List() that merge both sources and annotate 'shadowed' and 'missing'.
- **Rationale**: The AC's merge rule (registry first, then PATH; list shows both, annotated) is one cohesive piece of domain behavior. Splitting file I/O and PATH lookup into two packages would scatter that rule for no benefit.
- **Fitness Function**: List() marks a shadowed PATH entry and a missing registry entry correctly; Resolve() always prefers the registry entry — verified by Table-driven Go unit tests in internal/registry using a temporary SATURDAY_HOME and PATH
### All registry mutations (add/remove) go through one internal/registry helper that writes to a temp file in the same directory and renames it into place, ensuring directory mode 0700 and file mode 0600.
- **Rationale**: A single mutating code path means the atomicity and permission guarantees can't be bypassed by a future third mutation (e.g. a slice-2 plugin update) written against a different helper.
- **Fitness Function**: ~/.saturday (or $SATURDAY_HOME) is mode 0700 and plugins.json is mode 0600 immediately after add/remove; a write that fails before rename leaves plugins.json byte-for-byte untouched — verified by Go unit tests asserting os.Stat mode bits and file contents before/after a simulated failed write
### The new go-cli job in .github/workflows/packages.yml pins actions/checkout, actions/setup-go, and the golangci-lint action to full commit SHAs with version comments, and declares permissions: contents: read at job level, even though the repo's existing jobs still use floating tags.
- **Rationale**: iac-conventions.md's GitHub Actions rules are ALWAYS rules; the new job must not inherit the gap in the pre-existing jobs. Retrofitting those jobs is outside this feature's scope paths.
- **Trade-offs**:
  - The workflow file now has an inconsistent pinning style across jobs until a separate change retrofits the older ones; flagged explicitly rather than left for a reviewer to notice.
- **Fitness Function**: Every uses: line inside the go-cli job is a 40-character commit SHA with a version comment, never a floating tag — verified by Human PR review under Approval Gate #7 — no repo-wide Actions-pinning linter exists yet
### Complexity enforced via golangci-lint gocyclo at max-complexity 6 (bundled with govet/staticcheck/errcheck/unused/depguard) in apps/saturday-go-cli/.golangci.yml; coverage enforced via go test -coverprofile plus a new scripts/diff-coverage.sh failing below 85% on diff-touched lines.
- **Rationale**: Matches the framework-wide budgets in the acceptance criteria and go-conventions.md's named toolchain. .golangci.yml already exists and matches this shape.
- **Fitness Function**: Per-function cyclomatic complexity stays under 7; changed Go lines carry >=85% coverage — verified by golangci-lint gocyclo (min-complexity 7) plus scripts/diff-coverage.sh, both run in the go-cli CI job
### The gitlink-removal check (git ls-files -s apps/saturday-go-cli has no 160000 line) runs as a step inside the go-cli CI job rather than a separate script.
- **Rationale**: Co-locating the check with the module it protects avoids a third place that needs to know this module exists.
- **Fitness Function**: apps/saturday-go-cli carries no gitlink (mode 160000) entry — verified by git ls-files -s apps/saturday-go-cli | grep 160000 (expect no match) as a go-cli job step
### The dispatch-overhead benchmark (go test -bench=. ./internal/dispatch against the shared fake plugin, already present as dispatch_bench_test.go) runs in the go-cli CI job as an informational, non-gating step in slice 1.
- **Rationale**: Wall-clock benchmarks are noisy on shared CI runners; gating on them risks flaking the job for reasons unrelated to a real regression. The benchmark still must exist and run; the numeric threshold is human-judged until a noise baseline exists.
- **Trade-offs**:
  - A real regression above 50ms could land without failing CI until someone reads the benchmark output; revisit once there's a baseline to gate against.
- **Fitness Function**: A Go benchmark exists and runs against the shared fake plugin, reporting dispatch overhead — verified by go test -bench=. ./internal/dispatch runs in the go-cli job; pass/fail on the 50ms threshold is a human read of the output, not a CI gate
### Reserved built-in command names (help, version, plugin, doctor) live as a single exported slice/constant in internal/dispatch, consulted both by the cobra/fang command tree and by the plugin-collision check.
- **Rationale**: Prevents the literal list from drifting between 'which commands the CLI registers' and 'which names plugin add/dispatch must protect' — duplication design-principles.md's Simple Design rule forbids.
- **Fitness Function**: A plugin named like a built-in causes exactly one stderr warning per invocation and the built-in still runs — verified by Go unit test in internal/dispatch for each reserved name
### VHS tape files are plain `.tape` data files under apps/saturday-go-cli/demos/ (help.tape, version.tape, plugin-add.tape, plugin-list.tape, plugin-remove.tape, doctor.tape) — no Go code, since they are consumed by the external vhs binary, not the module's own toolchain.
- **Rationale**: These files are demo-recording data, not source; placing them outside internal/ and cmd/ keeps the established Clean Architecture layering (decision 2) from absorbing a concern that isn't Go code at all. Sibling to the Makefile target that drives them, matching this module's existing flat top-level layout (cmd/, internal/, scripts/).
- **Fitness Function**: Exactly one .tape file exists per slice-1 command named in the AC (help, version, plugin add, plugin list, plugin remove, doctor) — verified by make demo-check step listing apps/saturday-go-cli/demos/*.tape and diffing against the required command list; checked in qa-report.md since vhs is not guaranteed on CI runners
### `make demo-check` is a new Makefile target backed by a new shell script, apps/saturday-go-cli/scripts/demo-check.sh (the scripts/ directory already exists, currently empty, as scaffolding for exactly this). The script: checks `command -v vhs`, prints a skip message and exits 0 if absent; otherwise depends on `build`, stages the current-OS dist/ binary plus a `sat` symlink into a `mktemp -d` bin/ directory prepended to PATH, builds the shared internal/testsupport/fakeplugin binary via plain `go build` into the same temp tree, runs the six tapes in a fixed order (help, version, plugin add, plugin list, plugin remove, doctor) against a single SATURDAY_HOME set to another `mktemp -d` directory for the whole run, with the script's cwd set to that temp tree so every tape's relative `Output` path lands outside the repository, and fails (non-zero) if any `vhs` invocation errors.
- **Rationale**: Reuses the fake plugin binary already built for dispatch/registry/metadata tests instead of depending on a real Atlas build or any credential — keeps the recording deterministic, fast, and free of real secrets, matching the AC's 'fake plugin binary so no credential or private data appears.' A single shared SATURDAY_HOME run in a fixed add-before-list-before-remove order is required because plugin list and plugin remove need a plugin already registered by the plugin-add tape; resetting state between tapes would make the list/remove recordings empty or fail. Running `vhs` with cwd inside a `mktemp -d` tree (rather than hardcoding an absolute Output path into every committed .tape file) keeps each tape file looking exactly like a typed demo script a human would read, while still guaranteeing no GIF or cast artifact ever lands inside the repository working tree. Too much branching/looping logic for a single Makefile recipe line, so it is a script, consistent with the module's only other external-tool-presence check (none yet, but scripts/ already exists for this purpose).
- **Trade-offs**:
  - Running tapes in a fixed shared-state order couples the tape files to each other's side effects (plugin-list.tape's recorded output depends on plugin-add.tape having run first in the same demo-check invocation) — acceptable because this is throwaway demo state in a temp dir every run, not anything persisted or tested for correctness; the AC only requires that recordings exist and contain no credential, not that tapes be independently re-runnable.
- **Fitness Function**: Given vhs is installed, make demo-check runs a tape for every slice-1 command and exits 0, writing no GIF/cast file inside the repository; given vhs is absent, it prints a skip message and exits 0 without failing the build — verified by Local/QA-stage run of make demo-check in both presence and absence of vhs, exit code 0 checked in both paths and git status confirmed clean of new untracked media, recorded in qa-report.md; not wired into the go-cli CI job since vhs is not guaranteed on CI runners
### docs/recording-demos.md gains a new 'Go CLI (VHS)' section (tech-writer's task, out of architect/developer scope paths) documenting the tape files, the make demo-check target, the fake-plugin/no-credential approach, and an explicit stated exception to the page's existing 'commit only media a README shows' rule for this feature.
- **Rationale**: The page's existing rules govern the asciinema/Playwright Atlas demos; the Go CLI's VHS path is a distinct recording mechanism with its own no-commit rule (per this feature's AC) that needs to be visible on the same page rather than silently diverging from its stated conventions.
- **Fitness Function**: judgment-only — The page's existing rules govern the asciinema/Playwright Atlas demos; the Go CLI's VHS path is a distinct recording mechanism with its own no-commit rule (per this feature's AC) that needs to be visible on the same page rather than silently diverging from its stated conventions.

## Component Placement

- `PluginEntry, PluginMetadata, ValidatePluginName, ValidateMetadata` → Entities layer, `apps/saturday-go-cli/internal/domain` — Pure types and validation, zero I/O or exec dependency; the one home for the cross-plugin __metadata contract.
- `Dispatch orchestration, PluginResolver/MetadataFetcher interfaces, built-in collision handling, exit/signal mapping, Help()` → Use Cases layer, `apps/saturday-go-cli/internal/dispatch` — Application-specific orchestration; defines the interfaces its adapters implement, per go-conventions.md.
- `Registry file I/O (atomic write, 0600/0700) and PATH-merged plugin listing` → Adapters layer, `apps/saturday-go-cli/internal/registry` — Implements dispatch.PluginResolver/PluginRegistrar; the only package touching the filesystem for plugin location data.
- `__metadata handshake exec (timeout, 64KiB cap, schemaVersion/unknown-key rejection)` → Adapters layer, `apps/saturday-go-cli/internal/metadata` — Implements dispatch.MetadataFetcher; isolates the one exec call that needs strict resource limits.
- `lipgloss-formatted help/plugin-list/doctor-stub output` → Adapters layer, `apps/saturday-go-cli/internal/render` — Presentation concerns kept out of dispatch so dispatch returns structured data, not strings.
- `fang/cobra root command tree, DI wiring of registry+metadata into dispatch, main()` → Frameworks layer, `apps/saturday-go-cli/cmd/saturday` — Thinnest possible glue layer; the only package allowed to import both adapters and the use-case package.
- `Shared fake plugin fixture (test-only, also reused by demo-check)` → Frameworks layer, `apps/saturday-go-cli/internal/testsupport` — Standalone `go build`-able fixture driven by env vars; no production package imports it, and demo-check invokes it the same way `go build` does for tests.
- `saturday-atlas __metadata subcommand` → Frameworks layer, `packages/saturday-atlas/src/cli.ts` — Answers the handshake contract pinned in structural decision 3; version read from package.json, no new dependency.
- `VHS tape files for slice-1 commands` → Frameworks layer, `apps/saturday-go-cli/demos/` — Demo-recording data consumed by the external vhs binary, not Go source; kept outside the Clean Architecture package set.
- `demo-check driver script` → Frameworks layer, `apps/saturday-go-cli/scripts/demo-check.sh` — Too much branching (presence check, temp-dir staging, fixed-order tape run, fail-fast) for a single Makefile recipe line; scripts/ already exists in this module for exactly this kind of tooling glue.

## Bounded Context

- **Owning Context**: Saturday CLI (Plugin Runtime)
- **Context Crossings**: Saturday Atlas (packages/saturday-atlas) — must answer the __metadata contract pinned in structural decision 3., CI/CD Packages workflow (.github/workflows/packages.yml) — gains the go-cli job under Approval Gate #7., Demo/documentation tooling (docs/recording-demos.md) — gains a Go CLI VHS section describing a recording process distinct from the existing asciinema/Playwright one.

## Stability Design

- **Timeout** on internal/metadata's __metadata handshake (context.WithTimeout, 2s) — Prevents a hung or malicious plugin from blocking help/plugin list/doctor.
- **Resource cap** on internal/metadata's stdout read (io.LimitReader, 64KiB) — Prevents an oversized metadata response from exhausting memory.
- **Fail Fast** on plugin add with a name already registered — Exits 2 and writes nothing rather than silently overwriting; --force is the explicit, auditable override.
- **Deliberate absence of Timeout/Cap** on internal/dispatch's unconstrained plugin run — The user's chosen command must run under its own control; a CLI-imposed limit here would silently kill or truncate legitimate long-running or high-output plugins, which the NFRs explicitly forbid.
- **Fail-open (skip, not fail) on missing external tool** on make demo-check when vhs is not installed — vhs is a demo-only, human-facing dependency never required for the CLI to function; failing the build when a laptop or CI runner lacks it would punish an orthogonal concern.

## Observability Design

- structured log (log/slog): dispatch outcome — plugin name, source (registry|PATH), exit code emitted from internal/dispatch (cardinality: low, bounded by installed-plugin count)
- structured log (log/slog): metadata handshake failure kind — timeout|incompatible|invalid emitted from internal/metadata (cardinality: low, 3 failure kinds x installed-plugin count)

## Layer Boundary Checks

- [PASS] internal/domain must not import internal/dispatch, internal/registry, internal/metadata, internal/render, or cmd/saturday — Confirmed by direct inspection this session: internal/domain/entry.go and metadata.go import only stdlib (time, encoding/json). Enforced going forward by golangci-lint depguard rules in .golangci.yml.
- [PASS] internal/dispatch must not import internal/registry or internal/metadata directly — Confirmed by direct inspection this session: grep of internal/dispatch/*.go (excluding tests) shows only saturday/cli/internal/domain imports. Concrete adapters are wired only in cmd/saturday.
- [PASS] apps/saturday-go-cli and apps/console remain independent Go modules with no cross-module internal/ imports — No go.work file ties the two modules together; apps/console's module path (saturday/console) only resolves within its own tree. The loom MCP server (mcp__loom__*) was not registered in this session, so this was checked by reading go.mod/file layout directly rather than via the repo graph, per this agent's fallback instructions.

## Anti-Pattern Check

- Premature generalization: not found — Actively avoided: internal/dispatch's unconstrained exec call (decision 5) deliberately has no interface, since there is exactly one implementation and nothing mocks it.
- Anemic domain model: not found — internal/domain carries real validation behavior (ValidateMetadata, ValidatePluginName), not just getters/setters.
- God object: not found — internal/dispatch has four related responsibilities (built-in match, resolve, run+exit-map, help/doctor text assembly) that are cohesive today; flagged as a watch-item if slice 2 (run/TUI/--fix) adds more.
- Shotgun surgery: not found — Mitigated by decision 3 (one contract struct) and decision 7 (one merge rule in one package).
- Distributed monolith: not found — Not applicable — single binary, no service-to-service calls.
- Leaky abstraction: not found — PluginResolver/MetadataFetcher interfaces return domain types, not raw file handles or exec.Cmd values.

## Fitness Functions

- **internal/domain imports no other internal/* package and no os/exec; internal/dispatch imports neither internal/registry nor internal/metadata directly**
  - **Verification**: golangci-lint depguard rules in apps/saturday-go-cli/.golangci.yml, run in the go-cli CI job
  - **Owner**: Architect
- **ValidateMetadata accepts the AC example and rejects schemaVersion 2, an unknown top-level key, and each invalid name example**
  - **Verification**: Table-driven Go unit tests in internal/domain
  - **Owner**: Developer
- **make install creates sat as a symlink resolving to saturday**
  - **Verification**: Makefile-level readlink assertion step in the go-cli CI job
  - **Owner**: Developer
- **A signal-killed fake plugin yields exit 128+<signal>; a normal-exit fake plugin's exit code is mirrored exactly**
  - **Verification**: Go tests in internal/dispatch against internal/testsupport.BuildFakePlugin
  - **Owner**: Developer
- **The __metadata fetch times out at 2s and caps/truncates stdout at 64KiB without hanging or exhausting memory**
  - **Verification**: Go unit tests in internal/metadata with the fake plugin's FAKE_SLEEP_MS/FAKE_OUTPUT_SIZE modes
  - **Owner**: Developer
- **List() marks a shadowed PATH entry and a missing registry entry correctly; Resolve() always prefers the registry**
  - **Verification**: Table-driven Go unit tests in internal/registry with a temp SATURDAY_HOME and temp PATH
  - **Owner**: Developer
- **Registry directory/file permissions are 0700/0600 after every mutation; a failed write never corrupts the existing file**
  - **Verification**: Go unit tests asserting os.Stat mode bits and pre/post file contents
  - **Owner**: Developer
- **Every uses: line in the new go-cli CI job is a full commit SHA with a version comment**
  - **Verification**: Human PR review under Approval Gate #7 — no automated repo-wide Actions-pinning linter exists yet
  - **Owner**: DevOps
- **Per-function cyclomatic complexity < 7; changed Go lines carry >=85% coverage**
  - **Verification**: golangci-lint gocyclo (min-complexity 7) plus scripts/diff-coverage.sh in the go-cli CI job
  - **Owner**: DevOps
- **apps/saturday-go-cli carries no gitlink (mode 160000) entry**
  - **Verification**: git ls-files -s apps/saturday-go-cli check as a go-cli job step
  - **Owner**: DevOps
- **Dispatch overhead benchmark exists and runs against the shared fake plugin**
  - **Verification**: go test -bench=. ./internal/dispatch in the go-cli job; the <50ms threshold itself is human-reviewed, not CI-gated, in slice 1
  - **Owner**: Architect
- **A plugin named like a reserved built-in triggers exactly one stderr warning per invocation and the built-in still runs**
  - **Verification**: Go unit test in internal/dispatch per reserved name
  - **Owner**: Developer
- **The Atlas __metadata change adds no dependency and leaves pnpm-lock.yaml byte-for-byte unchanged**
  - **Verification**: git diff --exit-code pnpm-lock.yaml in CI
  - **Owner**: DevOps
- **make demo-check runs every VHS tape when vhs is present and skips cleanly (exit 0) when it is absent, in both cases leaving no GIF/cast file visible to git status**
  - **Verification**: Local/QA-stage run of make demo-check in both presence and absence of vhs, recorded in qa-report.md; not wired into the go-cli CI job since vhs is not guaranteed on CI runners
  - **Owner**: QA
- **Exactly one .tape file exists per slice-1 command (help, version, plugin add, plugin list, plugin remove, doctor)**
  - **Verification**: make demo-check step listing apps/saturday-go-cli/demos/*.tape against the required command list
  - **Owner**: QA

## Refactoring Opportunities

None

## Developer Handoff Notes

- Package layout is already implemented and matches this architecture: internal/domain (entities), internal/dispatch (use cases + interfaces), internal/registry + internal/metadata (adapters), internal/render (presentation adapter), cmd/saturday (framework/DI glue).
- go.mod already declares module saturday/cli, go 1.26.0, with pinned requires on charm.land/fang/v2, charm.land/lipgloss/v2, github.com/spf13/cobra, github.com/stretchr/testify, golang.org/x/sync.
- sat is a Makefile-created symlink to saturday — do not add argv[0] branching in Go code.
- The __metadata Go struct and ValidateMetadata (internal/domain) are the one place the handshake's shape is defined; do not re-validate schemaVersion/name format anywhere else.
- internal/dispatch must never import internal/registry or internal/metadata — only cmd/saturday wires the concrete adapters in via constructor injection. Verified already true in the current code.
- Never log or print the argv passed through to a dispatched plugin; structured logs should carry only plugin name, source, and exit/failure-kind — see observabilityDesign and architecture-guardrails.md #9.
- New work for this pass: add apps/saturday-go-cli/demos/*.tape (6 files) and apps/saturday-go-cli/scripts/demo-check.sh, then wire a `demo-check` target into the Makefile per structural decisions 14-15.
- demo-check.sh must reuse internal/testsupport/fakeplugin (plain `go build ./internal/testsupport/fakeplugin`, not the *testing.T-gated BuildFakePlugin helper) as the plugin the tapes register/list/remove/dispatch — never a real credential-bearing plugin.
- demo-check.sh runs all six tapes against one shared SATURDAY_HOME in the fixed order help, version, plugin-add, plugin-list, plugin-remove, doctor — plugin-list and plugin-remove depend on plugin-add having already run in the same invocation.
- demo-check.sh must set its own cwd to a mktemp -d directory before invoking vhs, so each tape's relative Output path lands outside the repository without needing an absolute path hardcoded into the committed .tape text.
- demo-check is NOT added to the go-cli CI job (vhs is not guaranteed on CI runners) — qa-engineer runs it locally/at QA stage and records the outcome in qa-report.md per the AC.
- DOMAIN_DICTIONARY.md additions for Plugin/Registry/Metadata/Check/Status/Need/Purpose/Fix are tech-writer's task, not the developer's.
- docs/recording-demos.md's new 'Go CLI (VHS)' section is tech-writer's task — do not edit that file as part of the Go/demo-check implementation.
- The new go-cli CI job must pin every action to a commit SHA even though the two pre-existing jobs in the same repo don't yet — intentional per structural decision 9, not something to 'fix' by loosening the new job.
- TEAM_TOPOLOGY.md does not exist in this repo, so team-topology-check was skipped rather than guessed at.
- The loom MCP server (mcp__loom__dependencies_of/dependents_of/describe) was not registered in this session; all layer-boundary checks above were done by reading the actual source files directly, not via the repo graph.
- RFC-level content (problem/alternatives/trade-offs for the demo-check design and the metadata-contract/layering decisions) is folded into structuralDecisions' rationale/tradeOffs above rather than a separate rfc-*.md file, because this session cannot write files under .claude/.

## Open Architectural Questions

- If a third Go app module is ever added to this monorepo, decide then whether golangci-lint config should be shared/extracted — kept per-module for now since neither existing Go app (console, saturday-mcp) shares one.
- internal/dispatch bundles four responsibilities (built-in match, resolve, run+exit-map, help/doctor text assembly); if slice 2 (run/TUI/--fix) adds substantially more built-in commands, revisit whether it should split — not needed for slice 1.
- Whether Go CLI VHS demo recording should eventually be folded into the existing record-demo skill (.claude/skills/record-demo/SKILL.md) or stay a separate docs/recording-demos.md section is deferred to a follow-up order — out of this order's scope paths.
