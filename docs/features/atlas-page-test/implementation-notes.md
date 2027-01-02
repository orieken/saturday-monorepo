---
feature: "atlas-page-test"
bounded_context: ""
domain_terms: ["Atlas", "AtlasNode", "AtlasEdge", "Finding"]
files_touched: ["packages/saturday-atlas/tests/render.test.ts", "packages/saturday-atlas/tests/page.spec.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-page-test

## Files Created

None

## Files Modified

- packages/saturday-atlas/tests/render.test.ts
- packages/saturday-atlas/tests/page.spec.ts

## Files Deleted

None

## Interface Design

None

## Named Refactoring Log

- **Extract Function** on `packages/saturday-atlas/tests/render.test.ts syntheticAtlas()` — Code reviewer flagged syntheticAtlas() as 40 lines, building node/edge/finding object shapes inline. Extracted buildSyntheticNode(i), buildSyntheticEdge(fromNode, toNode, verdict) and buildSyntheticFinding(node) as named helpers; syntheticAtlas() now composes them via .map() and is 6 lines.
- **Extract Function** on `packages/saturday-atlas/tests/page.spec.ts fixtureSourceLines()/tsFilesUnder()/isStructuralOnly()` — Replaced the three hand-picked nonSnippetLines in the 'embeds no fixture source line beyond each finding's snippet' test with a function that walks every fixture .ts file, trims each line the same way src/scan/text-smells.ts trims a snippet, and checks all of them against the rendered HTML minus the set of finding snippets — so the test's coverage matches both its name and AC #11.

## Self-Review Checklist

- [x] Every public method has an intention-revealing name
- [x] No function exceeds 30 LOC — syntheticAtlas() reduced from 40 to 6 lines; new helpers buildSyntheticNode/buildSyntheticEdge/buildSyntheticFinding and tsFilesUnder/fixtureSourceLines are each under 10 lines.
- [x] Cyclomatic complexity < 7 on all new functions
- [x] No primitive obsession — N/A — test-only data builders, matching existing AtlasNode/AtlasEdge/Finding domain types.
- [x] No feature envy
- [x] No magic numbers or strings — isStructuralOnly's regex and its rationale are commented inline since the filter criterion is non-obvious.
- [x] Dependency direction verified — Test files only; no production source changed in this pass.

## Simple Design Verification

- [x] Passes all tests — vitest: 6 files, 69 tests passed. playwright: 11/11 passed. tsc --noEmit clean.
- [x] Reveals intention — buildSyntheticNode/buildSyntheticEdge/buildSyntheticFinding and fixtureSourceLines/tsFilesUnder/isStructuralOnly each name exactly what they do.
- [x] No duplication — The node/edge/finding object-literal shapes that were duplicated inline in syntheticAtlas() are now built once each in their own helper.
- [x] Fewest elements — Verified by a standalone script (not committed) that without the isStructuralOnly filter the test produces 37 false-positive 'leaks' — all bare '}' / '});' lines that trivially appear in the page's own <script>/<style> — so the filter is load-bearing, not speculative.

## Key Decisions

- Filter fixture lines that are only braces/parens/semicolons (e.g. '}', '});') out of the leak check, via isStructuralOnly().: A literal full-line containment check against the rendered HTML, run against every fixture line, showed 37 false positives before this filter — all punctuation-only lines that are certain to appear in the page's own embedded <script>/<style> regardless of fixture content. They carry no fixture-specific information, so excluding them keeps the test honest about what a real leak looks like without weakening the assertion against any line with actual content (178 real lines are still checked, with zero leaks).

## Deviations from Analysis

None

## Dependencies Added

None

## Notes for QA

- Both code-reviewer blocking findings from the prior iteration are resolved: syntheticAtlas() in render.test.ts is now composed from three small named helpers, and the page.spec.ts leak test now checks all fixture source lines (minus finding snippets) instead of three hand-picked examples.
- The two non-blocking code-reviewer notes (renderedEdges() running inside page.evaluate(), and fullyParallel causing up to 6x redundant scans) were left as-is per the reviewer's own 'no change requested' verdict on each.

## Notes for DevOps

None
