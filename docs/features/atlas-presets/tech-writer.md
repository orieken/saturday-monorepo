# Documentation Report: atlas-presets

---
feature: "atlas-presets"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8"
domain_terms: ["Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node"]
files_touched: ["packages/saturday-atlas/README.md", "docs/features/README.md"]
issue_refs: ["intake/atlas-presets"]
linked_adrs: []
linked_kis: []
---

## Status: PASS

## Summary

Saturday Atlas can now place classes from suites that don't extend any Saturday base class.
`packages/saturday-atlas/README.md` documents the Layer map (`atlas.config.json`'s `layers` rules,
then the active Preset's rules, then the default test-path rule), the three shipped Presets
(`saturday`, `page-object`, `playwright-fixtures`) and the order Atlas auto-detects between them,
the `extends`/`name`/`path` Matcher kinds and their glob and length rules, the `--preset` flag and
`saturday-atlas init` subcommand, the new `unmapped` node kind and its "No layer" column, and the
`unmapped-classes` finding. `DOMAIN_DICTIONARY.md` already carries every term this feature needs
(added by the developer in the same change) — verified against the implementation, no further
entry required. `docs/features/README.md` gets a new row for this delivery.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or inside
  `packages/saturday-atlas/` (confirmed by search — the only `CHANGELOG.md` files in the repo
  belong to `.cursor/agents/` and `.claude/agents/`, which track the agent framework, not this
  product). Introducing one is a new convention this feature wasn't scoped to start.
- [x] **README.md** — `packages/saturday-atlas/README.md` updated: a `--preset` row added to the
  `Use` flags table; the `Exit codes` table's code-2 row extended to cover config and `init`
  errors; the `Layers` section rewritten around the Layer map concept with new `### Presets`,
  `### atlas.config.json`, and `### saturday-atlas init` subsections; the `Smells` table extended
  with `unmapped-classes` and notes that `raw-locator-in-page`/`assertion-in-model` also fire on
  Partials while `god-page` does not. `docs/features/README.md` (the delivered-features index)
  gets a new row for `atlas-presets`.

### Update if Applicable

- [ ] **API documentation** — N/A. No HTTP or OpenAPI surface; the CLI and `atlas.config.json`
  surfaces are covered under README.md above.
- [x] **Configuration docs** — Covered by the new `### atlas.config.json` section: all three
  top-level keys (`preset`, `layers`, `_comment`), the three Matcher kinds with one example each,
  the glob rules (`*`/`**` only, 300-character cap, no regex), the `path` safety rules (no
  absolute, no `..`), and the override precedence (`--preset` > config `preset` > auto-detection).
- [x] **Architecture Decision Record** — No new ADR written. `architecture-notes.md` (already
  persisted to `docs/features/atlas-presets/architecture-notes.md`) already records this
  feature's structural decisions — the fixture-node representation for `test.extend` entries, the
  optional-field additions to `Atlas`/`AtlasNode`, the closed three-variant `Matcher` type, and the
  zero-match-glob warning scoped to user rules only — each with rationale. This repository has no
  `docs/adr/` directory and no ADR convention anywhere in it (confirmed by search, consistent with
  every prior saturday-atlas delivery's own tech-writer report); architecture-notes.md is the
  durable record and a separate ADR would only duplicate it.
- [ ] **Getting started / setup guides** — N/A. No new setup steps; `init` is documented inline in
  the README where a user would look for it, not as a separate guide.
- [ ] **Migration guides** — N/A. No breaking change. `Atlas.meta.preset`/`presetReason` and
  `AtlasNode.placedBy` are additive optional fields (implementation-notes.md's Key Decisions); a
  consumer reading the existing JSON shape is unaffected.

### Code-Level Docs

- [x] Verified against the source: `src/config/layer-map.ts`, `src/config/presets.ts`,
  `src/config/schema.ts`, `src/config/detect.ts`, `src/config/init.ts`, and `src/config/matchers.ts`
  each already carry a module- or function-level comment stating the invariant a reader can't see
  from the name alone (the trust-boundary constraint `tests/config-trust-boundary.test.ts` enforces,
  the first-match-wins resolution order, the auto-detection order). These match the project's
  existing doc-comment convention in `packages/saturday-atlas/src` (comment above the construct,
  not a full docstring block) — no changes needed.
- [ ] No new exported function lacks a name that reveals its intent; none needed a comment added.

## Acceptance Criteria Documentation Coverage

- [x] `atlas.config.json`'s keys, the three Matcher kinds, and the glob/length/path rules —
  `### atlas.config.json`.
- [x] Preset auto-detection order and that `--preset` and the config's `preset` key both override
  it, `--preset` taking precedence — `### Presets` and `### atlas.config.json`'s last paragraph.
- [x] `saturday-atlas init <dir>` behavior, including the exit-2/unchanged-file case on an existing
  config — `### saturday-atlas init`.
- [x] The `unmapped` node kind, the "No layer" column, the `unmapped-classes` finding, and that an
  edge touching an unmapped node gets no verdict and no finding — `## Layers` and `## Smells`.
- [x] `raw-locator-in-page`/`assertion-in-model` applying to the Partial layer, and `god-page`
  staying Page-only — `## Smells` table.
- [x] New fixture suites (`fixtures/page-object-suite/`, `fixtures/playwright-fixtures-suite/`) as
  demonstrations of the two new presets, each with one deliberate wrong-direction dependency — noted
  under `## Use`, per qa-report.md's "Note for the README."
- [ ] The exact byte-for-byte "today's result on `fixtures/tangled-suite`" regression figure is not
  restated in the README — it is an internal test assertion (`tests/scanner.test.ts`), not
  user-facing documentation, and is covered below under Known Issues / Follow-ups instead.

## Known Issues / Follow-ups

- **Stale figure in the spec and analysis.md, not in any file this report touches**: both
  implementation-notes.md (Deviations) and qa-report.md (Known Gaps) independently confirm that
  `fixtures/tangled-suite`'s actual pre-feature baseline is 23 good / 1 sideways / 4 wrong edges,
  not the "18 green, 1 amber, 4 red" the pinned spec and analysis.md's acceptance criteria state.
  The feature reproduces the real baseline byte-for-byte; no test was weakened to chase the wrong
  number. This needs a human decision — correct the figure at the spec/analysis level, or confirm
  the fixture was already at 23/1/4 before this feature existed. Not a documentation gap: no
  user-facing doc states either number.
- **No end-to-end CLI test for the zero-match-glob warning's stderr text** (qa-report.md's Notes for
  Tech Writer) — the behavior itself is documented (`### atlas.config.json`'s warning paragraph)
  and unit-tested at the `LayerMap` level; only a CLI-level assertion of the printed text is
  missing. Flagged for QA/human judgment on whether that surface needs its own test, not a
  documentation action.
- No `CHANGELOG.md` exists anywhere in this repository today (root or package-level), consistent
  with every prior saturday-atlas delivery. This feature did not introduce one.

## Files Changed By This Report

- `packages/saturday-atlas/README.md` — new `### Presets`, `### atlas.config.json`, and
  `### saturday-atlas init` sections under `## Layers`; `--preset` flag row; extended exit-code and
  smells tables; fixture-suite note under `## Use`.
- `docs/features/README.md` — added the `atlas-presets` row to the delivered-features index.
