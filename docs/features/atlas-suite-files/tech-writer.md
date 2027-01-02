# Documentation Report: atlas-suite-files

---
feature: "atlas-suite-files"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8"
domain_terms: ["Base class", "Instance export", "Layer", "mapped", "Unmapped node"]
files_touched: ["packages/saturday-atlas/README.md", "docs/features/README.md"]
issue_refs: [".claude/factory/claims/atlas-suite-files.md (intake 1)"]
linked_adrs: []
linked_kis: []
---

## Status: PASS

## Summary

`packages/saturday-atlas/README.md` now documents the widened file-and-test-path scope this slice
adds: a new `## Files and test paths` section states the four scanned extensions (`.ts`, `.mjs`,
`.cjs`, `.js`), the skipped declaration suffixes and directories (including `cypress/downloads`,
`cypress/videos`, `cypress/screenshots`), and the broadened test-path pattern (`.spec`, `.test`,
`.steps`, `.cy`, `.e2e`, `step_definitions/`, `features/support/`, `cypress/e2e/`). The top overview
paragraph now names instance-export resolution (`export default new LoginPage()`) alongside the
existing aliased-import and barrel-re-export examples. `## Layers` gains a paragraph covering base
classes (no node, no finding, each subclass's panel shows `Extends: <name>`), test-file-declared
classes folding into their file's test node, and the no-edge/no-finding rule for a dependency
between two test nodes. `DOMAIN_DICTIONARY.md` already carries the `Base class` and `Instance
export` terms this change needs (added by the developer in the same change) — verified against the
implementation, no further entry required. `docs/features/README.md` gets a new row for this
delivery.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or inside
  `packages/saturday-atlas/` (confirmed by search), consistent with every prior saturday-atlas
  delivery. Introducing one is a new convention this feature wasn't scoped to start.
- [x] **README.md** — `packages/saturday-atlas/README.md` updated: the opening paragraph now names
  the four scanned extensions and instance-export resolution; a new `## Files and test paths`
  section states the scanned/skipped extensions, skipped directories, and the full test-path
  pattern; `## Layers` gains base-class exclusion, the `Extends:` panel line, test-file class
  folding, and the test-to-test no-edge rule. `docs/features/README.md` (the delivered-features
  index) gets a new row for `atlas-suite-files`.

### Update if Applicable

- [ ] **API documentation** — N/A. No HTTP or OpenAPI surface; the CLI and scan-behavior surfaces
  are covered under README.md above.
- [ ] **Configuration docs** — N/A. `atlas.config.json`'s shape is unchanged by this slice; no new
  config key was added.
- [x] **Architecture Decision Record** — No new ADR written. `architecture-notes.md` (already
  persisted to `docs/features/atlas-suite-files/architecture-notes.md`) already records this
  feature's structural decisions. This repository has no `docs/adr/` directory and no ADR
  convention anywhere in it (confirmed by search, consistent with every prior saturday-atlas
  delivery); architecture-notes.md is the durable record and a separate ADR would only duplicate it.
- [ ] **Getting started / setup guides** — N/A. No new setup step; the widened file scanning and
  test-path recognition are transparent to an existing user's command line.
- [ ] **Migration guides** — N/A. No breaking change. `AtlasNode.extends` is an additive optional
  field (implementation-notes.md's Interface Design); a consumer reading the existing JSON shape is
  unaffected.

### Code-Level Docs

- [x] Verified against the source: `src/scan/class-index.ts`'s new `ClassExclusions` collaborator
  and its `hasTwoSameLayerSubclasses`/`markTestFileExclusions`/`excludedBaseNameOf` methods each
  already carry a comment stating the invariant a reader can't see from the name alone (why
  `unmapped` siblings don't count toward base-class exclusion, why a test-file class redirects to
  its file's node). `src/scan/source-files.ts`'s `TEST_FILE_PATTERN` and
  `SKIPPED_CYPRESS_SUBDIRECTORIES` are self-describing via their names and an existing comment,
  matching this module's established convention (comment above the construct, not a full
  docstring). No changes needed.
- [ ] No new exported function lacks a name that reveals its intent; none needed a comment added.

## Acceptance Criteria Documentation Coverage

- [x] `.js`/`.mjs`/`.cjs` scanned like `.ts`; `.d.ts` (and `.d.mts`/`.d.cts`) skipped —
  `## Files and test paths`.
- [x] Skipped directories, including `cypress/downloads`, `cypress/videos`, `cypress/screenshots`
  (and that a top-level `videos/` is not skipped) — `## Files and test paths`.
- [x] Test-path recognition by name suffix (`.spec`, `.test`, `.steps`, `.cy`, `.e2e`) or directory
  (`step_definitions/`, `features/support/`, `cypress/e2e/`), any supported extension —
  `## Files and test paths`.
- [x] Instance-export resolution (`export default new LoginPage()` /
  `export const loginPage = new LoginPage()`) targeting the instantiated class — opening paragraph.
- [x] Base-class exclusion (no node, no finding) and the subclass detail-panel `Extends:` line; a
  base class with only one subclass keeps its own node — `## Layers`.
- [x] A class declared inside a test file folds into that file's test node instead of getting its
  own — `## Layers`.
- [x] A dependency between two test nodes draws no edge and produces no finding — `## Layers`.
- [ ] The exact `wdio-getters` (WD-1, WD-1b, WD-5, WD-6b), `saturday-structured`, and
  `ye-olde-magic-shop` benchmark figures are not restated in the README — they are internal
  test/benchmark assertions (`tests/scanner.test.ts`, `benchmarks/RESULTS.md`), not user-facing
  documentation, and are covered below under Known Issues / Follow-ups instead.
- [ ] `fixtures/tangled-suite`'s regression figure (18 green, 1 amber, 4 red) is likewise an internal
  test assertion, not restated in user-facing docs.

## Known Issues / Follow-ups

- **`review --include-source` still filters to `.ts`/`.js` only**: `src/review/build-input.ts`'s
  `SOURCE_EXTENSIONS` was not touched by this slice, so a `--include-source` review still cannot
  send the text of an `.mjs`/`.cjs` file named in an error finding, even though `scan` now reads all
  four extensions. The README's `--include-source` description (`### What leaves the machine`)
  still correctly describes current code — this is a real, narrower-than-`scan` limitation, not a
  documentation error, flagged here for a human or a later slice to decide whether `review` should
  widen to match.
- **Benchmark and regression figures live in tests, not docs**: as in every prior saturday-atlas
  delivery, exact pass/fail counts for the benchmark suites and `fixtures/tangled-suite` are
  asserted in `tests/scanner.test.ts` and shown in `benchmarks/RESULTS.md`, not restated in
  `README.md`. No user-facing doc states a number that could drift from the test.
- **Render-branch test gap, not a doc gap**: implementation-notes.md's Deviations section and
  qa-report.md both note that `tests/render.test.ts` does not execute the client-side `renderNode()`
  function's `Extends`/`placedBy` branches (vitest's node environment never runs the embedded
  script). The `Extends:` line's user-facing behavior is fully documented above
  (`## Layers`); the open item is test coverage of the rendering code, not documentation, and needs
  human or QA judgment on whether a Playwright case in `tests/page.spec.ts` should close it.
- No `CHANGELOG.md` exists anywhere in this repository today (root or package-level), consistent
  with every prior saturday-atlas delivery. This feature did not introduce one.

## Files Changed By This Report

- `packages/saturday-atlas/README.md` — opening paragraph now names the four scanned extensions and
  instance-export resolution; new `## Files and test paths` section (scanned/skipped extensions,
  skipped directories including the `cypress/` subdirectories, full test-path pattern); `## Layers`
  extended with a base-class-exclusion/`Extends:`-panel paragraph and a test-file-class-folding /
  test-to-test-no-edge paragraph; the old narrower test-pattern sentence now points to the new
  section instead of restating a stale pattern.
- `docs/features/README.md` — added the `atlas-suite-files` row to the delivered-features index.