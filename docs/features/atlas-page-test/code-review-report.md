---
feature: "atlas-page-test"
bounded_context: ""
domain_terms: ["Atlas", "AtlasNode", "AtlasEdge", "Finding"]
files_touched: ["packages/saturday-atlas/tests/render.test.ts"]
issue_refs: ["intake/atlas-page-test", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-page-test

## Overall Status

**APPROVED**

## Design Narrative

This slice adds a Playwright suite (tests/page.spec.ts) that scans the tangled-suite fixture through the package's public scanDirectory()/renderAtlasPage() exports, writes the result to a temp file, and drives it via a file:// URL to verify every Page acceptance criterion in a real browser. A new Vitest case in render.test.ts measures a synthetic 200-node Atlas's rendered byte size against the 1 MiB budget, now built from three small named helpers (buildSyntheticNode/Edge/Finding) instead of one 40-line function. No production code in src/report or src/scan is touched; this is purely new test infrastructure. Behaviour change: no.

## Design Score

- **Clarity** 4/5
- **Cohesion** 4/5
- **Coupling** 4/5
- **Craft** 4/5

## Security Surface

- fixtures/tangled-suite/lib/site/checkout.page.ts registers a selector containing literal <script>alert(1)</script> text; tests/page.spec.ts asserts it renders as inert text (no dialog fires, no <script> tag appears in #panel) — new proof for an existing trust-boundary control, not a new control.

## Performance Surface

- render.test.ts asserts renderAtlasPage() output for a synthetic 200-node Atlas stays under 1,048,576 bytes; measured 169,507 bytes (confirmed by re-running the suite this session).

## Test Design Review

- page.spec.ts: "embeds no fixture source line beyond each finding's snippet" — YES. Rewritten this iteration to walk every fixture .ts file, trim lines the same way text-smells.ts trims a snippet, subtract the set of finding snippet lines, assert the remaining set is non-empty (guards against a vacuous pass), then assert none of those lines appear in the rendered html. This now matches the test's name and AC #11, and would fail if any unlisted fixture line leaked — confirmed green on a real run (11/11 Playwright).
- render.test.ts: "keeps the rendered HTML under 1 MiB for a 200-node atlas" — YES. Assertion itself is unchanged from the prior iteration; only its data builder (syntheticAtlas) was refactored into buildSyntheticNode/buildSyntheticEdge/buildSyntheticFinding. Still asserts a real measured byte count against the budget — re-verified at 169,507 bytes this session.

## Verification of Developer Self-Review

- MISMATCH (non-blocking): the developer's Self-Review Checklist states the new helpers 'buildSyntheticNode/buildSyntheticEdge/buildSyntheticFinding and tsFilesUnder/fixtureSourceLines are each under 10 lines.' Measured directly: buildSyntheticNode is 16 lines, buildSyntheticEdge is 12, buildSyntheticFinding is 12, tsFilesUnder is 7, fixtureSourceLines is 4 — only 2 of 5 are actually under 10. The binding rule this checklist item exists to satisfy ('no function exceeds 30 LOC') still holds (max is 16), so this doesn't block, but the stated rationale overstates the terseness.
- Verified true: syntheticAtlas() is now 6 lines (read directly, lines 75-80 of render.test.ts), down from the 40 lines flagged in the prior review round — the blocking Extract Function finding is resolved.
- Verified true: the leak test now checks all fixture source lines (minus finding snippets) instead of three hand-picked examples — read directly, matches the developer's claim and resolves the prior review's blocking Strengthen Test Evidence finding.
- Verified true: 'Passes all tests' — re-ran both suites this session: Vitest 69/69 green, Playwright 11/11 green, and `tsc --noEmit` clean, independent of the developer's own run.

## Feedback for the Developer

### 1. Correct Self-Review Claim (non-blocking)
- **File**: `packages/saturday-atlas/tests/render.test.ts`
- **Smell**: Self-review checklist claims the new helper functions are 'each under 10 lines,' but buildSyntheticNode (16), buildSyntheticEdge (12), and buildSyntheticFinding (12) exceed that. The underlying architectural rule (<30 LOC per function) is still satisfied, so this is a documentation-accuracy gap, not a craft defect.
- **Instruction**: No code change required. If a self-review checklist states a specific line count as evidence, measure it before writing the claim — here the general '<30 LOC' claim was true but the more specific 'under 10 lines' aside was not.
