---
feature: "saturday-cli-plugins"
bounded_context: ""
domain_terms: ["Plugin", "Registry", "Metadata"]
files_touched: ["apps/saturday-go-cli/demos/help.tape", "apps/saturday-go-cli/demos/version.tape", "apps/saturday-go-cli/demos/plugin-add.tape", "apps/saturday-go-cli/demos/plugin-list.tape", "apps/saturday-go-cli/demos/plugin-remove.tape", "apps/saturday-go-cli/demos/doctor.tape", "apps/saturday-go-cli/scripts/demo-check.sh", "apps/saturday-go-cli/Makefile"]
issue_refs: ["intake/saturday-cli-plugins (slice 1 of features/saturday-cli.md)"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: saturday-cli-plugins

## Files Created

- apps/saturday-go-cli/demos/help.tape
- apps/saturday-go-cli/demos/version.tape
- apps/saturday-go-cli/demos/plugin-add.tape
- apps/saturday-go-cli/demos/plugin-list.tape
- apps/saturday-go-cli/demos/plugin-remove.tape
- apps/saturday-go-cli/demos/doctor.tape
- apps/saturday-go-cli/scripts/demo-check.sh

## Files Modified

- apps/saturday-go-cli/Makefile

## Files Deleted

None

## Interface Design

- apps/saturday-go-cli/scripts/demo-check.sh: a presence-gated script (skip+exit 0 if `vhs` absent) driven entirely by env vars it sets itself (PATH, SATURDAY_HOME, FAKEPLUGIN_PATH) — no flags, no stdin contract, callable only via `make demo-check`
- apps/saturday-go-cli/demos/*.tape: six VHS tape files, one per slice-1 command (help, version, plugin add, plugin list, plugin remove, doctor), each reading the shell env demo-check.sh exports rather than hardcoding a path or SATURDAY_HOME

## Named Refactoring Log

None

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage) — Reviewed existing Go surface (dispatch/registry/metadata/render) — unchanged this session. New shell script uses dist_binary/bin_dir/saturday_home/work_dir, no generic names.
- [x] No function exceeds 30 LOC — demo-check.sh is one linear script, no functions; longest logical block (tape loop) is 4 lines.
- [x] Cyclomatic complexity < 7 on all new functions — Not applicable to shell/tape files (no functions); confirmed unchanged on the Go side via `golangci-lint run ./...` (gocyclo min-complexity 7): 0 issues.
- [x] No primitive obsession: domain concepts wrapped in value objects, not raw strings/ints — Not applicable — no new Go/TS types added this session.
- [x] No feature envy: methods use their own class's data more than another's
- [x] No magic numbers or strings: all literals are named constants — demo-check.sh's tape names are the one place the fixed six-command list is spelled out, matching architecture-notes.md's explicit fixed-order requirement rather than a constant shared with Go code (different language/toolchain, no shared compile unit).
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — No Go package imports changed this session; re-confirmed via golangci-lint depguard: 0 issues.

## Simple Design Verification

- [x] Passes the tests — go test ./... -race: all 6 feature packages pass (86-100% coverage, unchanged from prior session). `make demo-check` ran end-to-end against the locally installed vhs 2.0.1: all six tapes recorded successfully, exit 0, nothing left in git status.
- [x] Reveals intention — Script variable names (dist_binary, bin_dir, saturday_home, work_dir, tape_dir) each name exactly the one thing they hold; tape files are named after the command they record.
- [x] No duplication — The fixed six-tape order and PATH/SATURDAY_HOME/FAKEPLUGIN_PATH setup live in exactly one place (demo-check.sh); no tape file repeats setup logic.
- [x] Fewest elements — Added only the two pieces analysis.md's Developer Tasks 15-16 required (tape files + demo-check.sh) plus the one Makefile target wiring them in — no new Go package, no new dependency.

## Key Decisions

- Left the existing apps/saturday-go-cli Go implementation and packages/saturday-atlas __metadata change untouched, and verified rather than rewrote them.: go build, go vet, golangci-lint run ./... (0 issues), and go test ./... -race (86-100% coverage across all 6 packages) all passed against the code already on disk from the prior developer attempt before I changed anything; vitest cli.test.ts (16/16) and a clean `git diff --exit-code pnpm-lock.yaml` also passed. The prior attempt's two rejections (run-events.jsonl) were both output-schema issues (an invalid field name, and a filesDeleted entry claiming a delete that wasn't this session's), not code defects, so rewriting working, tested code would have been pure waste.
- Implemented the one remaining gap from analysis.md's Developer Tasks 15-16: apps/saturday-go-cli/demos/*.tape (6 files) and apps/saturday-go-cli/scripts/demo-check.sh, wired as a new `demo-check: build` Makefile target.: These were the only Developer Tasks not yet done — demos/ and scripts/demo-check.sh did not exist on disk at the start of this session. Followed architecture-notes.md's structural decisions 14-15 exactly: vhs-presence check with skip+exit 0, native-OS dist/ binary + sat symlink staged into a mktemp bin dir prepended to PATH, internal/testsupport/fakeplugin built via plain `go build` (never the *testing.T-gated helper), one shared SATURDAY_HOME for the whole run, script cwd moved to its own mktemp dir so every tape's relative Output path lands outside the repository, and the fixed order help/version/plugin-add/plugin-list/plugin-remove/doctor since plugin-list and plugin-remove depend on plugin-add's registration.
- plugin-add.tape types `saturday plugin add "$FAKEPLUGIN_PATH"` rather than demo-check.sh substituting the path into the tape text.: vhs spawns its recorded shell inheriting the launching process's environment, so exporting FAKEPLUGIN_PATH in demo-check.sh before invoking vhs lets the tape expand it naturally at Enter time — keeps the .tape file looking like a typed command a human would read (matching the architect's stated rationale for the cwd-based Output-path approach) instead of a templated/generated file.
- Verified `make demo-check` against the vhs 2.0.1 binary actually installed on this machine rather than only inspecting the script.: Ran it twice: once to confirm all six .gif recordings are created successfully (exit 0) and land in a temp directory, and once more after `make clean` to confirm the `build` prerequisite re-creates dist/ correctly from a clean state. git status confirmed no .gif/.cast file or other new path appeared anywhere under apps/saturday-go-cli after either run.

## Deviations from Analysis

- QA smoke test AC: 'saturday plugin add packages/saturday-atlas/dist/cli.js then saturday atlas --help runs Atlas': Re-ran this manually this session: `saturday plugin add .../dist/cli.js` and `saturday plugin list` both succeed, and `saturday atlas --help` does dispatch to Atlas (stdio connected, exit code mirrored as 1). However Atlas's own CLI crashes with an uncaught ERR_PARSE_ARGS_UNKNOWN_OPTION on any unrecognized flag including --help — confirmed pre-existing and unrelated to this feature by running `node dist/cli.js --help` directly against the unmodified binary, which crashes identically. This is an Atlas argument-parsing bug outside this order's Developer Tasks (which only add the __metadata subcommand) and outside its scope paths beyond that addition; not fixed here. Flagging again for qa-report.md since it bears on how literally that AC's example should be read.

## Dependencies Added

None

## Notes for QA

- make demo-check verified working end-to-end this session against vhs 2.0.1 (installed via Homebrew on this machine): all six tapes (help, version, plugin-add, plugin-list, plugin-remove, doctor) recorded successfully, script exited 0, and `git status` showed no new GIF/cast file anywhere in the repository afterward. Please also run it yourselves and record the vhs-installed/ran path in qa-report.md per the AC.
- The demo-check script assumes `make build` has populated dist/saturday-<GOOS>-<GOARCH> — the Makefile's `demo-check: build` prerequisite handles this automatically; running `make demo-check` alone (not `make build demo-check`) is sufficient and is what CI/local usage should do.
- Re-confirmed this session: saturday plugin add + saturday atlas --help dispatches correctly, but Atlas's own --help crashes with ERR_PARSE_ARGS_UNKNOWN_OPTION (pre-existing bug, not introduced by this feature — see Deviations). Recommend deciding whether this needs its own follow-up ticket before treating that specific AC line as fully green.
- All previously-reported Go/TS verification still holds and was re-checked this session: go test ./... -race 86-100% coverage across 6 packages, golangci-lint run ./... 0 issues, go vet clean, vitest cli.test.ts 16/16 passed, pnpm-lock.yaml byte-for-byte unchanged.

## Notes for DevOps

- demo-check is intentionally not wired into the go-cli CI job (architecture-notes.md: vhs is not guaranteed on CI runners) — only qa-engineer runs it, locally/at QA stage, and records the outcome.
- The go-cli CI job itself (new job in .github/workflows/packages.yml, Approval Gate #7, SHA-pinned actions, go test ./... + golangci-lint run) was not added this session — still devops-engineer's task per the pipeline.
- apps/saturday-go-cli/.golangci.yml already enforces gocyclo/depguard/errcheck/govet/staticcheck/unused with 0 issues locally — wire `golangci-lint run ./...` into the new CI job's lint step as-is.
- A changed-line coverage-diff script (scripts/diff-coverage.sh, mentioned in architecture-notes.md) still does not exist — per-package coverage is 86-100% but no diff-scoped enforcement tool was added in this or the prior session.
