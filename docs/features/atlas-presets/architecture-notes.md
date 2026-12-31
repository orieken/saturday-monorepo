---
feature: "atlas-presets"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8"
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas", "Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node"]
files_touched: ["src/domain/model.ts", "src/domain/rules.ts", "src/scan/class-index.ts", "src/scan/scanner.ts", "src/scan/text-smells.ts", "src/scan/dependencies.ts", "src/config/layer-map.ts", "src/config/matchers.ts", "src/config/presets.ts", "src/config/schema.ts", "src/config/detect.ts", "src/config/init.ts", "src/cli.ts", "src/report/template.ts"]
issue_refs: ["intake/atlas-presets (claim id atlas-presets, intake 1)"]
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-presets

## Structural Decisions

### Put all Layer map logic in a new adapter-layer module, src/config/ (matchers.ts, presets.ts, schema.ts, detect.ts, layer-map.ts, init.ts), parallel to src/scan/. It may import src/domain/model.ts types; src/domain/ must never import from src/config/.
- **Rationale**: The Layer map translates untrusted repo config and detection heuristics into domain NodeKind decisions — the same kind of job src/scan/class-index.ts already does for AST data. It belongs beside scan/, not inside domain/ (which must stay free of parsing/IO concerns) and not folded into class-index.ts (which would grow it past a single responsibility).
- **Trade-offs**:
  - Six new files for one feature is more surface area than a single new file would be, but each file maps to one of the spec's own nouns (matcher, preset, schema, detection, map, init) — splitting them keeps each under Sandi Metz's class-size limits and keeps the trust-boundary code (matchers.ts, schema.ts) isolated from trusted code (presets.ts).
- **Fitness Function**: src/domain/* never imports src/config/* or src/scan/*; src/config/*.ts other than init.ts never imports node:fs, node:net, node:http, or node:child_process — verified by vitest: new tests/config-boundaries.test.ts scans the source text of src/domain/*.ts and src/config/*.ts for disallowed import specifiers
### src/config/schema.ts is the only module in the codebase allowed to turn atlas.config.json bytes into LayerRule[]. It must never call eval, Function, require(...), or construct a RegExp from config content, and must make no network or dynamic-import call.
- **Rationale**: This is the literal trust boundary the spec's NFR names (atlas.config.json comes from the scanned repository, not from Atlas itself). Concentrating untrusted-input parsing in one file makes the boundary auditable by source-text scan instead of by convention scattered across the codebase.
- **Fitness Function**: schema.ts and matchers.ts contain none of: eval(, new Function(, new RegExp(, require(, fetch(, node:net, node:http, node:child_process — verified by vitest: tests/config-trust-boundary.test.ts asserts via source-text scan of src/config/schema.ts and src/config/matchers.ts
### Glob matching for name and path matchers is hand-rolled in src/config/matchers.ts (segment-wise comparison supporting only * and **), not a regex engine or a third-party glob library. The same matchGlob() is reused by presets.ts for its own built-in rules, so there is exactly one matching dialect in the codebase.
- **Rationale**: A regex-backed or third-party glob implementation reopens the exact risk the trust boundary exists to close (ReDoS, unexpected metacharacter semantics, or a library that shells out). Reusing one matcher for both preset and user rules also means a developer can never accidentally give presets richer matching semantics than attacker-controlled config gets, which would make the boundary a false sense of safety.
- **Fitness Function**: matchGlob supports only literal segments, *, and **; assertSafeGlob/assertSafePath reject absolute paths and .. segments — verified by vitest: tests/matchers.test.ts — table-driven cases covering every preset's own glob plus an absolute-path case and a '..' case, both asserting rejection
### NodeKind gains 'unmapped', but LAYER_RANK is typed over RankedNodeKind = Exclude<NodeKind,'unmapped'>, and judgeDirection(from: RankedNodeKind, to: RankedNodeKind) only accepts that narrower type. buildEdges must bind from.kind/to.kind to local consts and `continue` past either being 'unmapped' before calling judgeDirection.
- **Rationale**: This is the exact correctness risk analysis.md flagged: LAYER_RANK is indexed by NodeKind with no entry for 'unmapped', so an unguarded lookup returns undefined and judgeDirection's comparisons silently produce a wrong verdict (falls through to 'sideways') instead of failing loudly. Narrowing the parameter type makes the exclusion a compile-time guarantee — the build breaks if the guard is ever removed — rather than a runtime convention a future edit can quietly violate.
- **Fitness Function**: judgeDirection is not callable with an 'unmapped' NodeKind; an edge touching an unmapped node is dropped before any verdict or finding is produced — verified by tsc --noEmit (existing build step) fails if LAYER_RANK gains an 'unmapped' entry or buildEdges calls judgeDirection without first narrowing past 'unmapped'; vitest: tests/rules.test.ts asserts buildEdges drops an edge touching a synthetic unmapped node and produces zero findings for it
### ClassIndex takes a LayerMap via constructor injection, replacing the hardcoded BASE_CLASS_KIND/CORE_CLASS_KIND lookup. addModelNode always adds a node for every declared class, setting kind: 'unmapped' when LayerMap has no match — it never again silently skips a class. ClassIndex delegates all matching to LayerMap and must not itself branch on Matcher kind.
- **Rationale**: Constructor injection (architecture-guardrails.md, no service locators) keeps ClassIndex a thin AST-indexing adapter instead of letting it re-absorb layer-assignment logic. Always adding a node (instead of skipping) is what makes 'No layer' column and the unmapped-classes finding possible — today's silent skip is precisely the defect this feature exists to remove.
- **Fitness Function**: every declared class produces exactly one AtlasNode, mapped or unmapped; zero classes are silently dropped — verified by vitest: tests/scanner.test.ts against fixtures/page-object-suite and fixtures/playwright-fixtures-suite asserting node count equals declared-class count
### Matcher is a closed three-variant type ({kind:'extends',baseClass} | {kind:'name',glob} | {kind:'path',glob}), defined once in layer-map.ts and shared by presets.ts (trusted) and schema.ts (untrusted). LayerMap.resolve() builds one ordered rule list (userRules, then presetRules, then a built-in default test-path rule) in its constructor and applies first-match-wins; it also records which rule placed each resolved node.
- **Rationale**: Matches the spec's Domain Language table (Layer map, Layer rule, Matcher) term-for-term, and means LayerMap never needs to know whether a rule came from atlas.config.json or a shipped preset. Building the ordered list once in the constructor — rather than re-deriving order at each resolve() call — is what makes the first-match-wins rule a single, testable code path instead of three call sites that could drift out of sync.
- **Fitness Function**: LayerMap.resolve returns the first matching rule in layers-then-preset-then-default order and records the matching rule's source — verified by vitest: tests/layer-map.test.ts — a rule-ordering case for the spec's own edge case ('a class matches two rules: the first wins, and the detail panel names it')
### detect.ts reuses presets.ts's SATURDAY_PRESET extends-rules and dependencies.ts's existing walk/callNamed AST helpers (exporting a callsTestExtend(file) helper from dependencies.ts) rather than hand-rolling a second extends-chain walker or a second test.extend detector.
- **Rationale**: Detection and resolution must never be allowed to silently diverge — if detect.ts used its own copy of 'which base classes count as saturday', a future edit to the saturday preset could change what gets mapped without changing what gets auto-detected, producing a confusing 'preset: saturday (default)' banner over a suite that detection itself would no longer call saturday.
- **Fitness Function**: judgment-only — Detection and resolution must never be allowed to silently diverge — if detect.ts used its own copy of 'which base classes count as saturday', a future edit to the saturday preset could change what gets mapped without changing what gets auto-detected, producing a confusing 'preset: saturday (default)' banner over a suite that detection itself would no longer call saturday.
### init.ts is the only file that opens atlas.config.json for writing. It builds the complete starter-config object in memory, checks existence first, and performs exactly one writeFileSync — it never opens an existing file in a truncating mode.
- **Rationale**: This is the mechanism, not just the intent, behind the AC that init must leave an existing config file byte-for-byte unchanged: checking existence before any write call (rather than catching a write error) means there is no window where a partial write could occur.
- **Fitness Function**: init exits 2 and leaves an existing atlas.config.json byte-for-byte unchanged; a fresh write round-trips through schema.ts's own parser without error — verified by vitest: tests/cli.test.ts — write a sentinel file, run init, assert file bytes and mtime unchanged plus exit code 2; a second case on an empty dir parsing the written file back through schema.ts
### scanner.ts builds the LayerMap exactly once per buildAtlas() call (after loading atlas.config.json and resolving the preset), not once per class, and passes it into ClassIndex's constructor.
- **Rationale**: Directly serves the <100ms NFR: per-class LayerMap construction would mean re-validating and re-compiling every glob rule once per declared class instead of once per scan.
- **Fitness Function**: parsing atlas.config.json and resolving every class's layer adds under 100ms to a scan of apps/ye-olde-magic-shop — verified by vitest: timing assertion comparing scanDirectory() duration with and without an atlas.config.json present (per analysis.md's proposed fitness function)
### The test-bypasses-model gating condition is computed once in scanner.ts from index.nodes (any site/flow/page kind present) and threaded into textFindings/testBypassFindings as an explicit boolean parameter, not re-derived inside text-smells.ts.
- **Rationale**: text-smells.ts operates file-by-file; the gating condition is a whole-suite property ('the layer map has placed at least one site, flow, or page class anywhere'). Computing it once in scanner.ts and passing it down avoids a second, possibly inconsistent, suite-wide scan inside the text-rules module.
- **Fitness Function**: test-bypasses-model never fires when the layer map placed zero site/flow/page classes — verified by vitest: tests/scanner.test.ts — a suite with raw page.locator() calls and zero mapped site/flow/page classes, asserting no test-bypasses-model finding
### The unmapped-classes info finding is produced by a new pure function in domain/rules.ts (alongside godPageFindings), using its own local name-limit constant rather than importing text-smells.ts's LISTED_LINE_LIMIT.
- **Rationale**: domain/rules.ts must never import from src/scan/ (Clean Architecture dependency direction) — even reaching into text-smells.ts for a formatting constant would be a layer violation for a cosmetic convenience.
- **Fitness Function**: unmapped-classes carries the exact unmapped count and at most the first 8 names, and domain/rules.ts imports nothing from src/scan/ — verified by vitest: tests/rules.test.ts asserts the finding's message/count on a nodes map with >8 unmapped entries; tests/config-boundaries.test.ts (see decision 1) covers the import check

## Component Placement

- `NodeKind ('unmapped'), RankedNodeKind, LAYER_RANK, Atlas.meta.preset/presetReason, AtlasNode.placedBy` → Entities layer, `src/domain/model.ts` — Pure domain types and constants; zero external dependencies, unchanged from today's placement.
- `unmappedClassFindings, narrowed judgeDirection/buildEdges` → Entities layer, `src/domain/rules.ts` — Pure functions over AtlasNode/AtlasEdge data; the direction-judging business rule the feature must not weaken.
- `ClassIndex (LayerMap-injected)` → Interface Adapters layer, `src/scan/class-index.ts` — Converts TypeScript AST into domain AtlasNodes; already the adapter that owned the hardcoded lookup this feature replaces.
- `buildAtlas/scanDirectory (config load, preset resolution, LayerMap construction)` → Interface Adapters layer, `src/scan/scanner.ts` — Orchestrates adapters into one Atlas; the natural place to decide file preset -> --preset flag -> detection precedence once per scan.
- `textFindings/testBypassFindings/rawLocatorFindings/assertionFindings (partial-layer and gating changes)` → Interface Adapters layer, `src/scan/text-smells.ts` — Text-pattern adapters over source lines; unchanged responsibility, widened layer check.
- `classEdges/testEdges/callsTestExtend` → Interface Adapters layer, `src/scan/dependencies.ts` — AST-walking adapter; gains one exported detection helper reused by detect.ts.
- `Matcher, LayerRule, ResolutionSubject, LayerMap` → Interface Adapters layer, `src/config/layer-map.ts` — Converts matcher+preset+default rules into a NodeKind decision for a declared class — an adapter over domain NodeKind, not a domain concept itself (it depends on untrusted/preset data, which domain types must not).
- `matchGlob, assertSafeGlob, assertSafePath` → Interface Adapters layer, `src/config/matchers.ts` — The hand-rolled trust-boundary matcher; isolated so its 'no regex, no fs beyond the scan root' property is independently auditable.
- `SATURDAY_PRESET, PAGE_OBJECT_PRESET, PLAYWRIGHT_FIXTURES_PRESET` → Interface Adapters layer, `src/config/presets.ts` — Trusted, hand-written LayerRule lists per the spec's preset table; not user-configurable, so not subject to the untrusted-input constraints schema.ts carries.
- `parseConfig, ConfigError` → Interface Adapters layer, `src/config/schema.ts` — The single ingestion point for untrusted atlas.config.json bytes.
- `detectPreset` → Interface Adapters layer, `src/config/detect.ts` — Reads parsed classes/files to choose a preset; depends on presets.ts and dependencies.ts, never duplicates their logic.
- `writeStarterConfig` → Interface Adapters layer, `src/config/init.ts` — The one place permitted to write atlas.config.json.
- `main() ('init' subcommand, '--preset' flag, config/schema exit-2 handling)` → Frameworks & Drivers layer, `src/cli.ts` — Process entrypoint: argv parsing, exit codes, stdout/stderr — kept thin per the existing pattern.
- `COLUMNS ('No layer'), renderHeader (preset/reason), renderNode (placedBy)` → Interface Adapters layer, `src/report/template.ts` — Presentation adapter converting Atlas JSON into the self-contained HTML/SVG report.

## Bounded Context

- **Owning Context**: Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8
- **Context Crossings**: @orieken/saturday-core base-class names (BASE_CLASS_KIND) — referenced by name only via the saturday preset's extends-matcher rules; saturday-core itself is unchanged., atlas-ci's CI step, which runs the existing saturday-atlas CLI and depends on its current exit codes and 'scan' subcommand continuing to work unchanged alongside the new 'init' subcommand.

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [PASS] src/domain/* must not import from src/scan/*, src/config/*, src/report/*, or src/cli.ts — mcp__loom__dependencies_of/describe were not available this session (no loom MCP server registered; no 'run loom index' confirmation possible), so this was checked by direct grep over every import statement in src/domain/*.ts. model.ts has zero imports; rules.ts imports only from './model'. Neither imports outside typescript/node builtins plus its own sibling. The plan above (sections 'structuralDecisions' and 'componentPlacement') keeps every new src/config/* and src/scan/* dependency pointing into src/domain/, never the reverse.
- [PASS] src/scan/*, src/report/* and src/cli.ts may depend on src/domain/* (outer-to-inner is the allowed direction) — Manual grep (same fallback as above) confirms today's src/scan/class-index.ts, dependencies.ts, scanner.ts, text-smells.ts, src/report/render.ts, and src/cli.ts already import from '../domain/model' and '../domain/rules' with no domain import running the other way.

## Anti-Pattern Check

- God object: not found — Risk to watch: ClassIndex already holds three maps (declared, declaredByName, nodes) and is now also the LayerMap consumer. Structural decision 5 bounds this by requiring ClassIndex to delegate all matching to LayerMap and never branch on Matcher kind itself — it must stay an AST-indexing adapter, not grow a second responsibility.
- Anemic domain model: not found — domain/model.ts holds data only and domain/rules.ts holds free functions over it — this is the codebase's established functional-core style predating this feature (Simple Design's 'fewest elements' over OO ceremony), not a smell this feature introduces.
- Leaky abstraction: not found — Risk to watch: class-index.ts, scanner.ts and detect.ts must only ever call layerMap.resolve(subject) and read .layer/.source — never switch on a Matcher's .kind themselves. Keeping Matcher's variants closed inside layer-map.ts/matchers.ts is what prevents this.
- Premature generalization: not found — The spec explicitly puts Cypress/WebdriverIO/Selenium presets and a Screenplay preset out of scope. presets.ts must stay a plain map of exactly three named presets — no generic plugin-registry or preset-loader mechanism should be introduced for hypothetical future presets.
- Shotgun surgery: not found — This feature does touch six existing files, but each change is additive and localized (one injected dependency, one new parameter, one widened layer check) rather than the same logic duplicated across files — see structural decisions 4, 5, 9 and 10 for the specific, bounded change at each site.

## Fitness Functions

- **saturday preset is byte-for-byte equivalent to pre-feature behavior on fixtures/tangled-suite (18 green, 1 amber, 4 red, same findings)**
  - **Verification**: vitest: tests/scanner.test.ts regression assertions, run with no atlas.config.json present
  - **Owner**: qa-engineer
- **atlas.config.json rejects absolute paths, .. segments, regex metacharacters, and unknown keys/layers/presets with exit code 2 naming the field**
  - **Verification**: vitest: new config-schema unit tests plus tests/cli.test.ts exit-code assertions
  - **Owner**: qa-engineer
- **page-object-suite and playwright-fixtures-suite fixtures each map >=90% of classes with the detected preset and no config, and each surfaces its one wrong-direction edge as red**
  - **Verification**: vitest: fixture-backed tests computing mapped/unmapped ratio and the edge verdict
  - **Owner**: qa-engineer
- **An edge touching an unmapped node never receives a verdict and never produces a finding**
  - **Verification**: tsc --noEmit plus vitest: unit test on buildEdges with a mixed mapped/unmapped node set
  - **Owner**: developer
- **Config parsing adds under 100ms to a scan of apps/ye-olde-magic-shop**
  - **Verification**: vitest: timing assertion comparing scan duration with and without atlas.config.json present
  - **Owner**: qa-engineer
- **schema.ts and matchers.ts contain no eval/Function/RegExp/dynamic-import/network call**
  - **Verification**: vitest: tests/config-trust-boundary.test.ts source-text scan
  - **Owner**: developer
- **pnpm-lock.yaml diff stays scoped to the saturday-atlas importer if a schema-validation dependency is introduced**
  - **Verification**: Manual diff review during code review — no scripted check exists for this today; architecture recommends adding no dependency at all (hand-rolled schema.ts/matchers.ts), which satisfies this trivially
  - **Owner**: code-reviewer

## Refactoring Opportunities

- Move Method on `ClassIndex.kindOf()'s recursive extends-chain walk` — This logic moves out of ClassIndex and into LayerMap's extends-matcher resolution (backed by presets.ts's data), since layer assignment is becoming rule-driven rather than a hardcoded lookup ClassIndex owns.
- Extract Function on `scan/scanner.ts buildAtlas()` — buildAtlas() is already dense; this feature adds config loading, preset resolution, LayerMap construction, and the hasModelClasses computation to it. Extract a resolveLayering(root, files, index) helper to keep buildAtlas under the Section IV 30-line function-length guardrail.

## Developer Handoff Notes

- Reproduce the pinned spec's preset table exactly (features/saturday-atlas-presets.md, 'Presets' section) — analysis.md's summary does not carry the full table: saturday = extends BaseSite/BaseFlow/BasePage/BasePartial/BaseElement/BaseFilter per layer (plus the existing CORE_CLASS_KIND external-class lookup for ButtonElement/InputElement/LinkElement, which moves to the saturday preset's own external-class map); page-object = flow name '*Actions'|'*Flow', page name '*Page' or path '**/pages/**', partial name '*Component'|'*Section' or path '**/components/**', no site/element/filter rules; playwright-fixtures = same page/partial rules as page-object plus flow name '*Flow'|'*Actions', and site = each fixture object a test.extend call declares, named after its variable.
- Per the claim's 'Settled' line, page-object's *Steps classes do NOT map to the flow layer — this is closed, do not re-open it even though the pinned spec's own Decisions section calls it a 'recommended default... confirm or change before the order runs.'
- The pinned spec's Edge Cases section says 'a glob matches nothing: warn once, do not fail' — this is not in analysis.md's acceptance criteria list. Implement it anyway (the claim pins the whole spec file), scoped to zero-match *user* layers rules only, not preset rules (a preset rule matching nothing in a given suite is the normal case, not a mistake to warn about). Flagged as openQuestions below for human confirmation of that scoping.
- AtlasNode needs a new optional field (e.g. placedBy?: string) carrying the LayerRule.source that resolved it, for the node detail panel; Atlas.meta needs preset and presetReason string fields for the report header. Both are additive to existing interfaces in domain/model.ts.
- template.ts: add a 'No layer' column (key 'unmapped', kinds: ['unmapped']) to COLUMNS after the existing six; render preset/presetReason in renderHeader's subline; render placedBy in renderNode's detail panel. Unmapped nodes will never appear in atlas.edges (buildEdges drops them), so they render as isolated boxes with no connecting lines — this is correct, not a bug to chase.
- Keep CORE_CLASS_KIND's role (resolving a bare saturday-core class name with no declaring file, e.g. ButtonElement) as a small external-class map carried per-preset (populated for saturday, empty for the other two), separate from LayerRule — it has no file path or extends chain to match against, so it cannot be expressed as a Matcher.
- No schema-validation dependency should be added — hand-roll schema.ts/matchers.ts (per structural decisions 1-3). This both satisfies the pnpm-lock.yaml AC with zero diff and keeps the trust-boundary fitness function (no eval/regex/network) auditable by source-text scan of code this team wrote.

## Open Architectural Questions

- Whether the 'a glob matches nothing: warn once, do not fail' edge case (pinned spec, Edge Cases) should also cover preset rules that match nothing in a given suite, or only user-authored 'layers' rules as this architecture assumes — confirm before qa-engineer writes the regression test for it.
- How a playwright-fixtures 'site' node (a fixture object test.extend declares, named after its variable) should be represented as an AtlasNode — every other NodeKind maps 1:1 to a ts.ClassDeclaration, but a test.extend fixture property is not a class declaration. Needs a concrete node-identity decision (e.g. a synthetic id keyed by file+fixture name) before developer can implement the playwright-fixtures preset's site rule; flagging rather than guessing the wire format.
- mcp__loom__dependencies_of/dependents_of/describe were not available in this session (no loom MCP server registered, so no 'run loom index' fallback message could even be produced) — all layer-boundary checks above used the direct-import-grep fallback and said so inline. If the graph is available in a later run, re-verify the two layerBoundaryChecks entries against it.
