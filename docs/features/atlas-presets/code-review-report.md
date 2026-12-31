---
feature: "atlas-presets"
bounded_context: ""
domain_terms: ["Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node", "Site Model", "Layer", "Dependency", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/scan/dependencies.ts"]
issue_refs: ["intake/atlas-presets"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-presets

## Overall Status

**APPROVED**

## Design Narrative

The feature adds a new src/config/ adapter module (matchers, presets, schema, detect, layer-map, init) that translates untrusted atlas.config.json bytes and three shipped presets into a single ordered LayerMap, injected into ClassIndex via constructor injection to replace the old hardcoded BASE_CLASS_KIND/CORE_CLASS_KIND lookup. NodeKind gains 'unmapped', narrowed out of LAYER_RANK/judgeDirection at compile time via RankedNodeKind, so an edge touching an unmapped node is dropped in buildEdges before any verdict or finding is produced, and ClassIndex now adds a node for every declared class instead of silently skipping unmatched ones. Behaviour change: yes.

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 4/5
- **Craft** 5/5

## Security Surface

- atlas.config.json is untrusted, repository-sourced input parsed only by src/config/schema.ts and src/config/matchers.ts; both verified (and vitest-enforced via tests/config-trust-boundary.test.ts) to contain no eval/new Function/new RegExp/require/fetch/node:net/node:http/node:child_process.
- Glob matching is hand-rolled (no regex engine): assertSafeGlob rejects any character outside literal segments and '*', assertSafePath additionally rejects absolute paths (including Windows drive-letter form) and exact '..' path segments.
- matchSegments memoizes failed (patternIndex, valueIndex) states, bounding '**'-heavy glob matching to avoid exponential backtracking — exactly the ReDoS-equivalent risk the performance-engineer stage flagged, with a dedicated bounded-time test.
- schema.ts caps layers rules at MAX_LAYER_RULES (500), closing the unbounded-rule-count risk the performance-engineer stage flagged for this trust boundary.
- init.ts performs existence-check-then-single-writeFileSync with no truncating open, so a re-run against an existing atlas.config.json cannot produce a partial write — verified by a byte-for-byte-unchanged test.

## Performance Surface

- LayerMap is constructed exactly once per buildAtlas() call (not per class), avoiding O(classes) rebuilds of the rule list.
- A dedicated timing test asserts atlas.config.json parsing adds under 100ms to a scan of apps/ye-olde-magic-shop, matching the NFR; passed locally (458ms for the full comparison, well inside budget).
- No network or DB calls exist anywhere in this feature's scope.

## Test Design Review

- tests/matchers.test.ts (matchGlob/assertSafeGlob/assertSafePath, 27 cases): YES — each case asserts a concrete true/false or a specific ConfigError throw against a real input/pattern pair; the bounded-time case asserts both a result value and an elapsed-time ceiling, not just 'did not hang'.
- tests/layer-map.test.ts (LayerMap.resolve/resolveFixture/warnUnmatchedUserRules, 8 cases): YES — each asserts the exact {layer, placedBy} tuple or the exact warned rule's source string via a real console.error spy, not a self-configured mock.
- tests/config-schema.test.ts (parseConfig, 16 cases): YES — valid-input cases assert the exact parsed LayerRule[]/preset shape; invalid-input cases assert ConfigError with a message naming the specific offending field via regex.
- tests/detect.test.ts (detectPreset, 5 cases): YES — each asserts the exact {preset, reason} pair against real parsed TypeScript source, including the transitive-extends and aliased test.extend cases.
- tests/config-trust-boundary.test.ts and tests/config-boundaries.test.ts (source-text scans): YES — these assert absence of specific forbidden tokens/import specifiers in the actual file text; they would fail if a forbidden API or cross-layer import were reintroduced.
- tests/cli.test.ts new cases (--preset validation/override, config-error exit 2, init subcommand): YES — each asserts both the process exit code and a concrete side effect (file written/not written, meta.preset value, byte-for-byte file content).
- tests/rules.test.ts new cases (buildEdges unmapped-edge drop, unmappedClassFindings count/cap): YES — asserts the edge array is empty and that the finding's message/count/node-id-count are exact, including that the 9th name is absent from the capped message.
- tests/scanner.test.ts new/modified cases (extends-loop unmapped nodes, perf budget, fixture-suite mapped ratio and red edge, unmapped-node edge/finding behavior): YES — each asserts concrete node kinds, exact mapped-ratio thresholds, specific edge endpoints by name, and specific finding content; the modified extends-loop test was deliberately changed from 'zero nodes' to 'two unmapped nodes' with the reason documented in implementation-notes.md's Deviations section.

## Verification of Developer Self-Review

- Intention-revealing names: confirmed — LayerMap/Matcher/LayerRule/Preset/ResolutionSubject match the spec's own Domain Language table term-for-term, and DOMAIN_DICTIONARY.md was updated with the same five terms verbatim.
- No function over 30 LOC / complexity < 7: confirmed by direct reading of every new and modified function; the only function near the stated budget is buildAtlas() itself, which the architecture notes explicitly call out and the developer extracted five helper functions to stay within it.
- No magic numbers/strings: confirmed — MAX_LAYER_RULES, UNMAPPED_NAME_LIMIT, DISALLOWED_CHARACTERS, DEFAULT_TEST_RULE_SOURCE are named constants.
- Dependency direction (domain never imports outward, config/* other than init.ts never touches fs/net/http/child_process): confirmed both by direct grep of every import statement and by the passing tests/config-boundaries.test.ts and tests/config-trust-boundary.test.ts.
- '148/148 vitest tests pass; tsc --noEmit clean': independently reproduced in this review — both commands were re-run and matched the claim exactly.
- 'No schema-validation dependency added; pnpm-lock.yaml/package.json untouched': independently verified via git status/diff — zero diff on both files.

## Feedback for the Developer

### 1. Tighten a detection heuristic (non-blocking)
- **File**: `packages/saturday-atlas/src/scan/dependencies.ts`
- **Smell**: callsTestExtend() (and fixtureDeclarations()) match any call named `extend` on any receiver, not specifically Playwright's `test`/aliased-`test` export. A suite that calls a common unrelated `.extend()` (e.g. lodash's `_.extend(dest, src)`, common in older test helpers) would be auto-detected as the playwright-fixtures preset with no config file present, actively working against this feature's own stated hypothesis ('a team that does not use Saturday can get a useful map with no setup') for that suite.
- **Instruction**: Non-blocking. If this surface matters in practice, narrow callsTestExtend to require the call chain's root identifier resolve to an import from '@playwright/test' (directly or via a local re-export like `export const test = base.extend(...)`), rather than matching the bare method name alone. Not a reason to withhold approval: the current behavior matches architecture-notes.md's explicit instruction to reuse the existing bare-name callNamed() helper, and the same bare-name-matching pattern is already an accepted precedent elsewhere in this file (REGISTER_CALLS, LOOKUP_CALLS).
### 2. Extend testEdges/classEdges to resolve fixture property-access chains (non-blocking)
- **File**: `packages/saturday-atlas/src/scan/dependencies.ts`
- **Smell**: Under the playwright-fixtures preset, the synthetic 'site' fixture node (e.g. `fixture:...#shop`) is never a `from`/`to` endpoint of any RawEdge: testEdges only resolves `site.cartPage`-style accessors through SiteRegistry.byAccessor, which is populated only from declared classes of kind 'site', never from a test.extend fixture object. A test destructuring `{ shop }` and calling `shop.inventory.addFirstToCart()` therefore produces zero edges from the test to the fixture, and from the fixture to the pages it wraps — the fixture's 'site' node renders fully isolated in the report.
- **Instruction**: Non-blocking — no acceptance criterion requires this connectivity, and the fixture-suite tests (mapped-ratio ≥90%, one red edge, one 'site'-kind node present) all pass without it. Worth a follow-up if the playwright-fixtures preset's value is meant to include dependency-direction judgment for fixture-wrapped pages, not just node-kind mapping.
