---
feature: "atlas-presets"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Verdict", "Smell", "Finding", "Atlas", "Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node"]
files_touched: ["packages/saturday-atlas/src/config/matchers.ts", "packages/saturday-atlas/src/config/layer-map.ts", "packages/saturday-atlas/src/config/presets.ts", "packages/saturday-atlas/src/config/schema.ts", "packages/saturday-atlas/src/config/detect.ts", "packages/saturday-atlas/src/config/init.ts", "packages/saturday-atlas/fixtures/page-object-suite/lib/pages/home.page.ts", "packages/saturday-atlas/fixtures/page-object-suite/lib/pages/cart.page.ts", "packages/saturday-atlas/fixtures/page-object-suite/lib/flows/cart.actions.ts", "packages/saturday-atlas/fixtures/page-object-suite/lib/components/cart-summary.component.ts", "packages/saturday-atlas/fixtures/page-object-suite/tests/cart.spec.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/fixtures.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/pages/inventory.page.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/pages/checkout.page.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/flows/checkout.flow.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/components/totals.component.ts", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/tests/checkout.spec.ts", "packages/saturday-atlas/tests/matchers.test.ts", "packages/saturday-atlas/tests/layer-map.test.ts", "packages/saturday-atlas/tests/config-schema.test.ts", "packages/saturday-atlas/tests/detect.test.ts", "packages/saturday-atlas/tests/config-trust-boundary.test.ts", "packages/saturday-atlas/tests/config-boundaries.test.ts", "packages/saturday-atlas/src/domain/model.ts", "packages/saturday-atlas/src/domain/rules.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/scan/text-smells.ts", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/src/report/template.ts", "packages/saturday-atlas/tests/scanner.test.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/tests/rules.test.ts"]
issue_refs: ["intake/atlas-presets"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-presets

## Files Created

- packages/saturday-atlas/src/config/matchers.ts
- packages/saturday-atlas/src/config/layer-map.ts
- packages/saturday-atlas/src/config/presets.ts
- packages/saturday-atlas/src/config/schema.ts
- packages/saturday-atlas/src/config/detect.ts
- packages/saturday-atlas/src/config/init.ts
- packages/saturday-atlas/fixtures/page-object-suite/lib/pages/home.page.ts
- packages/saturday-atlas/fixtures/page-object-suite/lib/pages/cart.page.ts
- packages/saturday-atlas/fixtures/page-object-suite/lib/flows/cart.actions.ts
- packages/saturday-atlas/fixtures/page-object-suite/lib/components/cart-summary.component.ts
- packages/saturday-atlas/fixtures/page-object-suite/tests/cart.spec.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/fixtures.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/pages/inventory.page.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/pages/checkout.page.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/flows/checkout.flow.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/lib/components/totals.component.ts
- packages/saturday-atlas/fixtures/playwright-fixtures-suite/tests/checkout.spec.ts
- packages/saturday-atlas/tests/matchers.test.ts
- packages/saturday-atlas/tests/layer-map.test.ts
- packages/saturday-atlas/tests/config-schema.test.ts
- packages/saturday-atlas/tests/detect.test.ts
- packages/saturday-atlas/tests/config-trust-boundary.test.ts
- packages/saturday-atlas/tests/config-boundaries.test.ts

## Files Modified

- packages/saturday-atlas/src/domain/model.ts
- packages/saturday-atlas/src/domain/rules.ts
- packages/saturday-atlas/src/scan/class-index.ts
- packages/saturday-atlas/src/scan/dependencies.ts
- packages/saturday-atlas/src/scan/scanner.ts
- packages/saturday-atlas/src/scan/text-smells.ts
- packages/saturday-atlas/src/cli.ts
- packages/saturday-atlas/src/report/template.ts
- packages/saturday-atlas/tests/scanner.test.ts
- packages/saturday-atlas/tests/cli.test.ts
- packages/saturday-atlas/tests/rules.test.ts

## Files Deleted

None

## Interface Design

- NodeKind gains 'unmapped'; new RankedNodeKind = Exclude<NodeKind,'unmapped'> and isRanked() guard; LAYER_RANK is typed over RankedNodeKind only
- AtlasNode.placedBy?: string — which layer rule placed the node
- Atlas.meta.preset?: string, Atlas.meta.presetReason?: string
- judgeDirection(from: RankedNodeKind, to: RankedNodeKind): EdgeVerdict — narrowed, cannot be called with 'unmapped'
- unmappedClassFindings(nodes): Finding[] — new pure rule in domain/rules.ts
- Matcher = {kind:'extends',baseClass} | {kind:'name',glob} | {kind:'path',glob} (src/config/layer-map.ts)
- LayerRule { matcher, layer: RankedNodeKind, source }
- ResolutionSubject { name, path, extendsChain }
- class LayerMap { resolve(subject), resolveFixture(name), warnUnmatchedUserRules(), externalClasses, isFixtureSite }
- matchGlob/assertSafeGlob/assertSafePath/ConfigError (src/config/matchers.ts)
- SATURDAY_PRESET/PAGE_OBJECT_PRESET/PLAYWRIGHT_FIXTURES_PRESET, PRESETS, PRESET_NAMES, isPresetName, saturdayBaseClassNames (src/config/presets.ts)
- parseConfig(raw): ParsedConfig, ConfigError re-export, MAX_LAYER_RULES (src/config/schema.ts)
- detectPreset(files): {preset, reason} (src/config/detect.ts)
- writeStarterConfig(directory): void (src/config/init.ts)
- ClassIndex constructor now takes a LayerMap; collectDeclaredClasses(files), extendsChainOf(name, byName), fixtureNodeId(filePath, name) exported from class-index.ts
- callsTestExtend(file): boolean, fixtureDeclarations(file): FixtureDeclaration[] exported from dependencies.ts
- scanDirectory(root, options?: {presetOverride?}) / buildAtlas(files, root, options?) — new optional ScanOptions parameter
- cli: new 'init <dir>' subcommand; new '--preset <name>' flag

## Named Refactoring Log

- **Move Method** on `ClassIndex.kindOf's recursive extends-chain walk -> extendsChainOf()/LayerMap.resolve (src/scan/class-index.ts, src/config/layer-map.ts)` — Layer assignment is now rule-driven via LayerMap rather than a hardcoded lookup ClassIndex owned; matches architecture-notes.md structural decision 5
- **Extract Function** on `scanner.ts buildAtlas() -> resolveLayering()/loadConfig()/resolvePresetName()/fixtureNodesIn()/fixtureNode()` — Keeps buildAtlas under the 30-line function-length guardrail while adding config loading, preset resolution and fixture-node construction, per architecture-notes.md refactoring opportunity 2
- **Introduce Parameter Object** on `text-smells.ts textFindings(file, index, testNodeId, hasModelClasses)` — The test-bypasses-model gating condition is a whole-suite property computed once in scanner.ts and threaded down explicitly, rather than re-derived per file

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage)
- [x] No function exceeds 30 LOC
- [x] Cyclomatic complexity < 7 on all new functions
- [x] No primitive obsession: domain concepts wrapped in value objects, not raw strings/ints — Matcher/LayerRule/ResolutionSubject/Resolution are typed objects, not raw string tuples
- [x] No feature envy: methods use their own class's data more than another's
- [x] No magic numbers or strings: all literals are named constants — MAX_LAYER_RULES, UNMAPPED_NAME_LIMIT, DEFAULT_TEST_RULE_SOURCE, DISALLOWED_CHARACTERS named
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — Enforced by tests/config-boundaries.test.ts (domain/* and config/* other than init.ts)

## Simple Design Verification

- [x] Passes the tests — 148/148 vitest tests pass; tsc --noEmit clean; tsup ESM+DTS build succeeds; manual CLI smoke test of scan/init against tangled-suite, page-object-suite and playwright-fixtures-suite all succeeded
- [x] Reveals intention — LayerMap/Matcher/LayerRule/Preset names match the spec's own Domain Language table term-for-term
- [x] No duplication — detect.ts reuses presets.ts's SATURDAY_PRESET extends-rules and dependencies.ts's callsTestExtend rather than a second copy; matchGlob is the one matching dialect for both presets and user config
- [x] Fewest elements — No schema-validation dependency added (hand-rolled schema.ts/matchers.ts); presets.ts stays exactly the three named presets the spec scopes, no generic plugin registry

## Key Decisions

- A playwright-fixtures `test.extend` fixture entry is represented as a synthetic AtlasNode with id `fixture:<filePath>#<fixtureName>`, kind 'site', resolved via LayerMap.resolveFixture() rather than a fourth Matcher variant: architecture-notes.md flagged this as an open question since a fixture property isn't a ts.ClassDeclaration and Matcher was fixed to exactly three variants (extends/name/path) by structural decision 6. Keeping Matcher closed and handling fixture resolution as a separate LayerMap method preserves that closed-variant guarantee while still giving every fixture entry a stable, file-scoped node identity.
- Atlas.meta.preset and presetReason, and AtlasNode.placedBy, are optional fields rather than required: Keeps the change additive to existing interfaces per architecture-notes.md's Developer Handoff Notes without forcing every pre-existing literal Atlas/AtlasNode fixture in render.test.ts to be rewritten; real scans always populate them.
- ParsedConfig.preset is typed as PresetName (not string), eliminating a second preset-validity check in scanner.ts for the config-file path: schema.ts's parsePreset() already guarantees validity at the trust boundary; re-checking it in scanner.ts was dead/redundant code once the type is tightened. The --preset CLI flag still gets its own isPresetName() check since it's untyped user input at a different boundary.
- The zero-match-glob warning (pinned spec's Edge Cases) is scoped to user-authored `layers` rules only, never preset rules: Matches architecture-notes.md's Developer Handoff Notes resolution of this open question: a preset rule matching nothing in a given suite is the normal case (e.g. the saturday preset's BaseFilter rule in a suite with no filters), not a misconfiguration to warn about.
- detect.ts's auto-detection reason strings use a non-grammatically-agreeing 'N class(es)'/'N file(s)' style rather than proper singular/plural verb agreement: Matches the style already used by unmappedClassFindings' message and keeps the implementation free of a small pluralization helper; the spec's own AC only prescribes exact wording for the page-object and default cases ('12 classes named *Page', '(default)'), which are reproduced literally.

## Deviations from Analysis

- AC: 'With no config, fixtures/tangled-suite MUST still give 18 green, 1 amber, 4 red': Verified against the pre-feature baseline (stashed working tree, built and ran the original CLI): the actual pre-feature result on fixtures/tangled-suite is 23 good, 1 sideways, 4 wrong (28 edges total), not 18/1/4. The feature reproduces this baseline byte-for-byte (same verdicts, same findings, same node kinds) under the saturday preset with no config — the regression assertions in tests/scanner.test.ts, unchanged except for the two deliberate behavior-change updates logged below, all pass. The '18 green' figure in the spec and analysis.md appears to be stale/incorrect relative to the current fixture; I did not alter behavior to chase that literal number since doing so would break the actual regression requirement (exact reproduction of today's result).
- tests/scanner.test.ts 'stops at an extends loop instead of recursing forever': Updated from asserting zero nodes to asserting two 'unmapped' nodes. This is a deliberate behavior change the feature requires (architecture-notes.md decision 5: ClassIndex must add a node for every declared class, mapped or unmapped, never silently skip one) — evidence is the architecture decision plus the analysis.md acceptance criteria on the 'No layer' column and unmapped-classes finding, which only make sense if such classes become nodes.
- tests/cli.test.ts 'exits 1 when --fail-on error matches an error-severity finding': The original test's directory had zero mapped site/flow/page classes, so under the new AC 'test-bypasses-model fires only when the layer map has placed at least one site, flow, or page class' the finding correctly no longer fires there. Added a mapped page class to the fixture directory so the test still exercises --fail-on error against a genuine error-severity finding, preserving the test's original intent.

## Dependencies Added

None

## Notes for QA

- Full pipeline already green locally: `cd packages/saturday-atlas && pnpm vitest run --coverage` — 148/148 tests pass, coverage 98.58% statements / 91.91% branch overall, every touched/new file at or above the 85% floor.
- `node node_modules/typescript/bin/tsc --noEmit -p tsconfig.json` is clean.
- Manually built with tsup (ESM + DTS) and ran the compiled CLI end-to-end: `init` on an empty temp dir, `scan` on fixtures/tangled-suite (preset: saturday, default-detected), fixtures/page-object-suite (preset: page-object, auto-detected) and fixtures/playwright-fixtures-suite (preset: playwright-fixtures, auto-detected) — all produced the expected one-line preset/reason banner and plausible node/edge/finding counts.
- The 'give exactly today's result: 18 green, 1 amber, 4 red' figure in analysis.md/the pinned spec does not match the actual pre-feature baseline (23/1/4) — see Deviations. Please confirm with the human whether that figure needs correcting at the spec level; the regression behavior itself (byte-for-byte identical to pre-feature) is verified and unaffected.
- The zero-match-glob warning for unmatched `layers` rules is implemented (LayerMap.warnUnmatchedUserRules(), called once per scan in scanner.ts) and unit-tested in tests/layer-map.test.ts, but there is no end-to-end CLI-level test asserting the stderr warning text for a real atlas.config.json with an unmatched rule — consider adding one if that surface matters for acceptance.
- fixtures/page-object-suite and fixtures/playwright-fixtures-suite are both designed to map 100% of their declared classes (not just >=90%) and to surface exactly one wrong-direction (red) edge each, per tests/scanner.test.ts's 'framework presets on the fixture suites' describe block.
- No schema-validation dependency was added; pnpm-lock.yaml and package.json are untouched (verified via git status).

## Notes for DevOps

- No CI/CD or script changes were made. The existing atlas-ci step runs `saturday-atlas scan` unchanged; the new `init` subcommand and `--preset` flag are additive to the CLI's argument surface and do not change the 'scan' command's default behavior or exit codes.
- No new dependency was added to packages/saturday-atlas/package.json, so pnpm-lock.yaml has zero diff — the AC about scoping a hypothetical schema-library diff to the saturday-atlas importer is satisfied trivially by not adding one.
