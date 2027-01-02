---
feature: "saturday-cli-plugins"
bounded_context: ""
domain_terms: ["Plugin", "Registry", "Metadata"]
files_touched: ["apps/saturday-go-cli/scripts/demo-check.sh"]
issue_refs: ["intake/saturday-cli-plugins (slice 1 of features/saturday-cli.md)"]
linked_adrs: []
linked_kis: []
---

# Code Review: saturday-cli-plugins

## Overall Status

**APPROVED**

## Design Narrative

This pass adds only a demo-recording harness: six declarative VHS `.tape` files under `apps/saturday-go-cli/demos/` plus `scripts/demo-check.sh`, wired through a new `demo-check: build` Makefile target. The script stages the built binary, a `sat` symlink, and a `go build`-only fake-plugin fixture into temp directories, runs the six tapes in a fixed dependency order against one shared `SATURDAY_HOME`, and writes every recording outside the repository. It fails open (skip, exit 0) when `vhs` is absent, so it can never break a build that lacks the tool. Behaviour change: yes.

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 5/5
- **Craft** 4/5

## Security Surface

- Script only ever registers/dispatches the in-repo fake plugin fixture (env-var-driven, no real binary, no credential) — matches the AC's 'no credential or private data appears' requirement.
- Recordings are written to mktemp directories outside the repo tree and never committed; verified by re-running make demo-check and checking git status.

## Performance Surface

None

## Test Design Review

- This diff adds or modifies no test files — only demos/*.tape (VHS data files, not test code), scripts/demo-check.sh, and a Makefile target. There is no test evidence to judge.

## Verification of Developer Self-Review

- Developer's claim that golangci-lint run ./... is 0 issues: confirmed by re-running it directly against the worktree.
- Developer's claim that make demo-check runs end-to-end (exit 0, all six tapes recorded, no new untracked file left in git status): confirmed by re-running make demo-check against the locally installed vhs 2.0.1 and checking git status afterward — output matched exactly.

## Feedback for the Developer

### 1. Tighten fitness function to match its own description (non-blocking)
- **File**: `apps/saturday-go-cli/scripts/demo-check.sh`
- **Smell**: architecture-notes.md describes this fitness function as 'listing apps/saturday-go-cli/demos/*.tape and diffing against the required command list,' but the script instead hardcodes the six names into its for-loop. A deleted tape is still caught (vhs errors on the missing file, set -e fails the script), but an orphaned extra .tape file added later would silently never run and never be flagged — the drift-detection half of the stated fitness function doesn't exist yet.
- **Instruction**: Non-blocking. If this fitness function is meant to literally catch file-list drift (not just missing files), add a one-line check comparing `ls demos/*.tape` against the fixed command list before the loop, and fail if they differ. Not required for this slice — the six required tapes all exist and all run correctly today.
