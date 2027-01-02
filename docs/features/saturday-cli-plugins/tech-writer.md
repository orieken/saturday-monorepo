# Documentation Report: saturday-cli-plugins

---
feature: "saturday-cli-plugins"
bounded_context: "Saturday CLI (Plugin Runtime) — DOMAIN_DICTIONARY.md section 9"
domain_terms: ["Plugin", "Built-in command", "Dispatch", "Registry", "__metadata handshake", "Plugin status"]
files_touched: ["apps/saturday-go-cli/README.md", "packages/saturday-atlas/README.md", "docs/recording-demos.md", "DOMAIN_DICTIONARY.md", "docs/ADR-0002-cli-plugin-architecture.md", "README.md", "docs/features/README.md"]
issue_refs: ["intake/saturday-cli-plugins (slice 1 of features/saturday-cli.md)"]
linked_adrs: ["docs/ADR-0001-cli-language.md", "docs/ADR-0002-cli-plugin-architecture.md"]
linked_kis: []
---

## Status: PASS

## Summary

`apps/saturday-go-cli` now has a README: built-in commands, how dispatch and exit codes work, the
plugin registry and `__metadata` handshake with its field rules, the handshake's timeout/cap
limits, and the exit-code table — written from the actual `cmd/saturday`, `internal/dispatch`,
`internal/registry`, and `internal/metadata` source, not from the spec. `packages/saturday-atlas/README.md`'s
"Use as a saturday plugin" example swapped `saturday atlas --help` for a working invocation
(`scan ... --out atlas.html`) and added a line naming the pre-existing `--help` bug QA found, so a
reader following the README does not hit a crash. `docs/recording-demos.md` gained the "Go CLI
(VHS)" section architecture-notes.md assigned to this stage, stating plainly that these recordings
are never committed — an explicit, named exception to the page's own "commit only media a README
shows" rule. `DOMAIN_DICTIONARY.md` gained a new product-domain section for the six terms slice 1
actually implements (Plugin, Built-in command, Dispatch, Registry, `__metadata` handshake, Plugin
status) — not the broader "Check/Need/Purpose/Fix" set architecture-notes.md mentioned, since those
belong to `doctor`'s slice-2 behavior, which does not exist yet. A new `docs/ADR-0002-cli-plugin-architecture.md`
records the decision itself, naming it as the realization of the Go/protocol path
`docs/ADR-0001-cli-language.md` named as a possible future step, without marking ADR-0001
superseded — the Node-based tools it chose for are still Node, now reachable as plugins rather
than rewritten. The root `README.md`'s Applications table row for the Go CLI no longer says
"(Planned)". `docs/features/README.md` gets a new row for this delivery.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or inside
  `apps/saturday-go-cli/` or `packages/saturday-atlas/` (confirmed by search — the only
  `CHANGELOG.md` files in the repo belong to `.cursor/agents/` and `.claude/agents/`, which track
  the agent framework, not this product). Consistent with every prior delivery's tech-writer
  report in this repo; introducing one is a new convention this feature wasn't scoped to start.
- [x] **README.md** — New `apps/saturday-go-cli/README.md` (the app had none). `packages/saturday-atlas/README.md`'s
  plugin example fixed to a working command. Root `README.md`'s Applications table row updated from
  "(Planned)" to the real, implemented behavior.

### Update if Applicable

- [ ] **API documentation** — N/A. No HTTP or OpenAPI surface; the CLI surface is documented under
  `apps/saturday-go-cli/README.md` and the `__metadata` wire shape is documented there and in
  `packages/saturday-atlas/README.md`.
- [x] **Configuration docs** — Covered in `apps/saturday-go-cli/README.md`: the `SATURDAY_HOME`
  environment variable, the registry file's location, permissions (`0600`/`0700`), and atomic-write
  behavior.
- [x] **Architecture Decision Record** — New `docs/ADR-0002-cli-plugin-architecture.md`, referencing
  and building on the directly relevant existing `docs/ADR-0001-cli-language.md` (confirmed present
  at `docs/ADR-0001-cli-language.md` — this repository does have an ADR convention at the repo root,
  `docs/ADR-NNNN-title.md`, distinct from `saturday-mcp/docs/adrs/` and `prototype-runner/docs/adrs/`,
  which are sub-project-local). `architecture-notes.md`'s own Structural Decisions remain the
  detailed engineering record; the ADR captures the higher-level "why Go, why a plugin protocol"
  decision ADR-0001 explicitly anticipated and names as fulfilled, without editing or superseding
  ADR-0001 itself.
- [ ] **Getting started / setup guides** — N/A. `apps/saturday-go-cli/README.md`'s own Install and
  Development sections cover this; no separate guide needed for a single new app.
- [ ] **Migration guides** — N/A. No breaking change; this replaces an empty gitlink, not working
  code.

### Code-Level Docs

- [x] Verified against the source: every new/changed Go package already carries a package-level
  comment naming the invariant a reader can't see from the name alone (`internal/dispatch`'s
  unconstrained-run vs. `internal/metadata`'s constrained-handshake split, `internal/registry`'s
  atomic-write guarantee, `cmd/saturday`'s cobra-bypass rationale for plugin argv) — confirmed
  unchanged and accurate this session; no gaps found requiring a new comment.
- [ ] No new exported function lacks a name that reveals its intent; none needed a comment added.

## Acceptance Criteria Documentation Coverage

- [x] Dispatch behavior (registry-then-PATH, first match wins, stdio passthrough, exit code /
  `128 + signal` mirroring, no plugin may shadow a built-in) — `apps/saturday-go-cli/README.md`'s
  "Running a plugin" and "Exit codes".
- [x] `doctor`'s slice-1 stub behavior (`doctor is not available yet`, exit 2) — "Built-in commands"
  table, stated as not available yet rather than described as if implemented.
- [x] `plugin add`/`list`/`remove` behavior, the `__metadata` JSON shape, the name pattern, and the
  registry's atomicity/permissions — "Plugins" and "The registry" sections.
- [x] The `__metadata` handshake's 2-second timeout, 64 KiB cap, and bounded concurrency (8 at
  once) on `help`/`plugin list` — "The `__metadata` handshake's limits".
- [x] Control-character stripping on `version`/`description` before `saturday` prints them (the
  security-reviewer's HIGH finding and its suggested documentation line) — "Plugins" field table.
- [x] `saturday plugin add packages/saturday-atlas/dist/cli.js` then running Atlas — documented in
  both READMEs with a command QA confirmed actually works (`scan ... --out atlas.html`), and the
  `--help` crash named as Atlas's own pre-existing bug rather than silently using the spec's
  literal (broken) example.
- [x] VHS demo recording: the six tapes, the fixed order and why, the disposable fake plugin and
  shared `SATURDAY_HOME`, writing outside the repo, and the explicit exception to "commit only
  media a README shows" — `docs/recording-demos.md`'s new "Go CLI (VHS)" section.
- [x] `sat` behaving identically to `saturday` — "Saturday Go CLI" intro paragraph.
- [ ] The dispatch-overhead benchmark (<50ms) and the go-cli CI job itself are not documented here:
  the benchmark is an internal, non-gating CI step and the CI job is devops-engineer's
  not-yet-done stage (see Known Issues below) — nothing user-facing to write yet.

## Known Issues / Follow-ups

- **Files touched outside this order's declared `scope.paths`.** The intake claim
  (`.claude/factory/claims/saturday-cli-plugins.md`) scopes this delivery to
  `apps/saturday-go-cli/**`, `packages/saturday-atlas/**`, `.github/workflows/packages.yml`,
  `docs/recording-demos.md`, and `docs/features/saturday-cli-plugins/**`. This report also wrote
  `DOMAIN_DICTIONARY.md`, `docs/ADR-0002-cli-plugin-architecture.md`, root `README.md`, and
  `docs/features/README.md` — none matched by that glob. `DOMAIN_DICTIONARY.md` is nonetheless
  explicitly listed in `analysis.md`'s own `files_touched` and flagged as an outstanding
  Definition-of-Done item in `qa-report.md`'s Notes for Tech Writer, and `docs/features/README.md`
  is the same index-row update every prior delivery's tech-writer stage in this repo has made
  (see `docs/features/atlas-presets/tech-writer.md`) — both read as in-scope documentation closure,
  not scope creep. The new ADR and the root README row are this stage's own judgment call, lower
  confidence than the other two. Flagging for human review per `approval-gates.md` Gate #6 rather
  than treating the absence of an explicit block as permission.
- **`.github/workflows/packages.yml` does not yet have the `go-cli` CI job** (Approval Gate #7) —
  confirmed still devops-engineer's stage, which runs after this one. Nothing to document yet; the
  new `apps/saturday-go-cli/README.md`'s Development section documents `make test`/`make lint`
  directly, which the job should simply call.
- **The golangci-lint `gocyclo` off-by-one** qa-report.md and implementation-notes.md both flagged
  (`min-complexity: 7` doesn't catch a function at exactly complexity 7) is a `.golangci.yml`
  config fix, not a documentation gap — not addressed here, left for whoever owns that file next.
- **`scripts/diff-coverage.sh`**, mentioned in `architecture-notes.md`'s Structural Decisions as the
  changed-line coverage gate, still does not exist in either this or the prior developer session.
  Not a documentation item; flagging again since it affects what the go-cli CI job (next stage)
  can actually enforce.
- No `CHANGELOG.md` exists anywhere in this repository today (root or package-level), consistent
  with every prior delivery. This feature did not introduce one.

## Files Changed By This Report

- `apps/saturday-go-cli/README.md` — new. Built-in commands, dispatch and exit-code behavior, the
  plugin registry and `__metadata` handshake (fields, limits, status values), install/build/test
  commands, and a pointer to the new ADR and to the demos section.
- `packages/saturday-atlas/README.md` — "Use as a saturday plugin" example swapped from the
  crashing `saturday atlas --help` to a working `scan` invocation, with a line naming the
  pre-existing Atlas `--help` bug so the README doesn't mislead a reader who tries it literally.
- `docs/recording-demos.md` — new "Go CLI (VHS)" section: the six tapes, `make demo-check`'s steps,
  the disposable-fixture/no-credential approach, and the stated exception to "commit only media a
  README shows."
- `DOMAIN_DICTIONARY.md` — new section 9, "Saturday CLI (Plugin Runtime)": Plugin, Built-in
  command, Dispatch, Registry, `__metadata` handshake, Plugin status.
- `docs/ADR-0002-cli-plugin-architecture.md` — new. Records the Go-dispatcher-plus-protocol
  decision as the realization of the path `docs/ADR-0001-cli-language.md` named, without
  superseding it.
- `README.md` (root) — Applications table row for Saturday Go CLI updated from "(Planned)" to its
  real, shipped behavior.
- `docs/features/README.md` — added the `saturday-cli-plugins` row to the delivered-features index.