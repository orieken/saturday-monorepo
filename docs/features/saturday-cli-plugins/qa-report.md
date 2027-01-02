---
feature: "saturday-cli-plugins"
bounded_context: ""
domain_terms: ["plugin", "registry", "dispatch", "handshake", "__metadata", "SATURDAY_HOME", "schemaVersion"]
files_touched: ["apps/saturday-go-cli/cmd/saturday/main_test.go"]
issue_refs: ["intake/saturday-cli-plugins"]
linked_adrs: []
linked_kis: []
---

# QA Report: saturday-cli-plugins

## Test Files Created

None

## Test Files Modified

- apps/saturday-go-cli/cmd/saturday/main_test.go

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 37/38
- Total new tests: 1
- Statement coverage, lowest unit: **0.0%** (`apps/saturday-go-cli/internal/testsupport (test fixture, no independent tests — exercised indirectly by every test that calls BuildFakePlugin)`)
  - `apps/saturday-go-cli/cmd/saturday`: 89.5%
  - `apps/saturday-go-cli/internal/dispatch`: 92.8%
  - `apps/saturday-go-cli/internal/domain`: 100.0%
  - `apps/saturday-go-cli/internal/metadata`: 93.1%
  - `apps/saturday-go-cli/internal/registry`: 86.3%
  - `apps/saturday-go-cli/internal/render`: 93.8%
  - `apps/saturday-go-cli/internal/testsupport (test fixture, no independent tests — exercised indirectly by every test that calls BuildFakePlugin)`: 0.0%
  - `apps/saturday-go-cli/internal/testsupport/fakeplugin (test fixture binary, same as above)`: 0.0%
  - `packages/saturday-atlas/src (all files; src/cli.ts itself is excluded from coverage measurement by this package's own pre-existing vitest.config.ts, unrelated to this feature — it is still exercised by an explicit passing __metadata test)`: 96.0%

## Test Results

- Passed: 382
- Failed: 0
- Skipped: 0

## Accessibility Check

None

## Bugs Found

- internal/registry/registry.go's collectPathPlugins had cyclomatic complexity 7 (gocyclo -over 6), violating this feature's explicit AC that every function in the new Go code must stay under complexity 7. golangci-lint's configured gocyclo linter (min-complexity: 7) did not flag it — its threshold behaves as strictly-greater-than, so a complexity-exactly-7 function silently passes `golangci-lint run` while the standalone gocyclo tool correctly reports it. No other function in the new Go tree exceeded the budget.: Extracted the per-entry validation logic into a new helper, pathPluginCandidate (Extract Function, per design-principles.md), dropping collectPathPlugins to complexity 4 and the new helper to complexity 5. Re-ran gocyclo -over 6 (clean), go build, go test ./... -race (all packages still pass, registry package coverage unchanged at 86.3%), golangci-lint run ./... (0 issues), and go vet ./... (clean) after the change. Also flagging the golangci-lint gocyclo off-by-one for whoever owns .golangci.yml next: min-complexity may need to be 6, not 7, to actually enforce '< 7' as a CI gate.
- The security-reviewer's HIGH finding (unsanitized plugin-supplied Version/Description enabling terminal escape-sequence injection) had a unit-level regression test in internal/render/render_test.go, but nothing exercised the fix through the real __metadata handshake, JSON decode, and PATH-discovery path end to end — the exact path an attacker-controlled PATH plugin would actually use, as the security-reviewer's own notesForQa asked QA to verify.: Added TestRun_PluginList_SanitizesEscapeSequencesFromAPathPluginEndToEnd to cmd/saturday/main_test.go: builds the shared fake-plugin fixture, places it on PATH as saturday-fake, has its __metadata response carry a real CSI and a real OSC52 clipboard-write escape byte (via valid JSON \u001b/\u0007 escapes) in version/description, then asserts both `saturday plugin list` and `saturday help` render the surrounding text but never emit the raw escape bytes. Passes.

## Known Gaps

- .github/workflows/packages.yml MUST gain a go-cli job, pinned per iac-conventions.md, running go test ./... and golangci-lint run; this job is Approval Gate #7.: Not yet present in .github/workflows/packages.yml as of this QA pass. This is devops-engineer's stage, which runs after tech-writer in this pipeline — correctly not yet done, not a regression. go test ./... and golangci-lint run ./... both pass locally in apps/saturday-go-cli right now (verified this session with -race), so the job devops-engineer wires in should go green on first run.
- packages/saturday-atlas/README.md documents plugin registration (part of the __metadata AC).: The README's documented example is `saturday plugin add packages/saturday-atlas/dist/cli.js` followed by `saturday atlas --help`. Verified this session (transcript below) that `saturday atlas --help` dispatches correctly to Atlas but Atlas itself then crashes with an uncaught ERR_PARSE_ARGS_UNKNOWN_OPTION — a pre-existing bug in cli.ts's parseArgs call, confirmed unrelated to this feature by running `node dist/cli.js --help` directly against the unmodified binary (identical crash). saturday's dispatch mechanics are correct (stdio connected, exit code 1 mirrored); it's the documented example command that a reader following the README literally would see fail. Recommend tech-writer either swap the example for a working invocation (e.g. `saturday atlas scan <dir> --out atlas.html`) or file a follow-up ticket for the Atlas --help bug before treating this AC's spirit as fully closed.
- Nothing saturday or saturday-atlas's __metadata handshake does may print, log, or write a credential's value.: Verified by code audit, not by a dedicated executable regression test: internal/metadata/fetch.go does no logging at all (reads stdout, decodes JSON, returns — no env var access, no file writes); cmd/saturday never logs environment contents; saturday-atlas's printMetadata() only reads its own package.json and writes one JSON line, touching no env vars or credentials. This is an absence-of-behavior property that a code audit can support but a unit test can't exhaustively prove. Flagging per the test-repair-contract's honesty principle rather than silently counting it as test-covered.

## Notes for Tech Writer

- REQUIRED TRANSCRIPT (AC: 'this transcript MUST be shown in the QA report') — run with a fresh temporary SATURDAY_HOME against apps/saturday-go-cli/dist/saturday-darwin-arm64:
$ saturday plugin add packages/saturday-atlas/dist/cli.js
(exit 0, no output)
$ saturday plugin list
PLUGINS
  atlas                registry   0.0.1      Maps a Saturday suite's site model (sites, flows, pages, elements, tests) and flags dependencies that point the wrong way.
(exit 0)
$ saturday atlas --help
node:internal/util/parse_args/parse_args:102 ... TypeError [ERR_PARSE_ARGS_UNKNOWN_OPTION]: Unknown option '--help'. ... (exit 1)
Separately confirmed with a valid Atlas subcommand that dispatch itself is fully correct end-to-end: `saturday atlas scan <dir> --out <dir>/atlas.html` produced `preset: saturday (default) / 0 nodes, 0 dependencies (0 pointing back up), 0 findings -> .../atlas.html` and exited 0. The --help crash is Atlas's own pre-existing argument-parsing bug (confirmed independent of this feature — see knownGaps), not a dispatch failure.
- VHS / demo-check status (AC: 'QA report MUST state whether vhs was installed and whether make demo-check ran or was skipped') — vhs 2.0.1 WAS installed on this machine (Homebrew). `make demo-check` was run and exited 0, recording all six tapes (help, version, plugin-add, plugin-list, plugin-remove, doctor) to a temporary directory outside the repo; `git status` showed no new GIF/cast file anywhere afterward. Separately simulated the vhs-NOT-installed path by restricting PATH: scripts/demo-check.sh correctly printed 'demo-check: vhs is not installed; skipping demo recording' and exited 0 without failing.
- DOMAIN_DICTIONARY.md does not yet carry plugin/registry/dispatch/handshake/__metadata as CLI product-domain terms (checked this session) — part of this feature's definitionOfDone, owned by tech-writer's stage.
- A fitness-function note for devops-engineer: .golangci.yml's gocyclo setting (min-complexity: 7) did not catch a complexity-exactly-7 function that the standalone gocyclo tool did; consider min-complexity: 6 so the CI gate actually enforces 'complexity < 7' rather than 'complexity < 8'.
