---
feature: "atlas-suite-files"
bounded_context: "Saturday Atlas (Site Model Graph)"
domain_terms: ["Base class", "Instance export", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Site Model", "Unmapped node"]
files_touched: ["packages/saturday-atlas/src/scan/source-files.ts", "packages/saturday-atlas/src/scan/program.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/domain/rules.ts", "packages/saturday-atlas/src/domain/model.ts", "packages/saturday-atlas/src/report/template.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-suite-files

## Structural Decisions

### Extend source-files.ts's file walk to .js/.mjs/.cjs (skipping .d.ts/.d.mts/.d.cts) and broaden TEST_FILE_PATTERN/SKIPPED_DIRECTORIES as specified, purely as an extension of the existing scan-layer pattern — no new abstraction.
- **Rationale**: This is additive within an established pattern (Skip-the-architect case #2 in CLAUDE.md), so it's a low-risk decision; it's included here only because it ships in the same PR as the exclusion-model decisions below.
- **Trade-offs**:
  - Marginally larger SKIPPED_DIRECTORIES/TEST_FILE_PATTERN regexes to keep readable as named constants, not inline literals.
- **Fitness Function**: A Cypress/.js/.mjs/.cjs suite scans identically to an equivalent .ts suite; node_modules/dist/build/coverage skip anywhere, cypress/downloads|videos|screenshots skip only under cypress/ — verified by vitest: packages/saturday-atlas/tests/source-files.test.ts new cases, plus `pnpm --filter @orieken/saturday-atlas run benchmark` regenerating benchmarks/RESULTS.md
### In program.ts, set allowJs: true and extend resolveRelative's candidate list to .js/.mjs/.cjs/index.js, returning the ts.Extension that actually matched the resolved candidate instead of hardcoding ts.Extension.Ts.
- **Rationale**: ClassIndex.resolve()/declaredClassAt() depend on the checker resolving cross-file symbols; without this, every correctness fix below silently fails on non-.ts suites. This is infrastructure glue for the type checker, which is program.ts's existing sole responsibility — no new file needed.
- **Trade-offs**:
  - One more branch in resolveRelative's candidate-match logic; keep it as a small ordered array + find, not a new resolver class.
- **Fitness Function**: resolveRelative resolves a relative import to a .js/.mjs/.cjs/index.js candidate with the matching ts.Extension, and a symbol declared in one of those files is resolvable through the checker — verified by vitest: packages/saturday-atlas/tests/program.test.ts new cases per extension, plus an integration case feeding ClassIndex.resolve() across a .js import
### Split ClassIndex's node creation into three passes inside the existing class (no new class, no new file): resolve every declared class's layer first (pure, no node yet) → determine which declared classes are excluded (a class is a 'base class' when 2+ other locally-declared, non-excluded classes directly extend it — DeclaredClass.extendsName only, not the transitive chain — and resolve to the same layer) → create an AtlasNode only for surviving classes, recording the excluded base class's name on each subclass via the new AtlasNode.extends field.
- **Rationale**: Reversibility: Moderate. Keeps the fix localized to ClassIndex's existing single responsibility (declared-class bookkeeping + node creation) per Simple Design's 'fewest elements' — rejected introducing a generic ExclusionReason abstraction now. The analyst flagged that 2 more exclusion reasons may arrive in later slices (non-class nodes, candidate pages); generalizing ahead of that third case would be Premature Generalization with only one confirmed future consumer. Revisit as a named concept once a 3rd reason actually lands.
- **Trade-offs**:
  - class-index.ts grows past its current size and the constructor gains two more private passes — code-reviewer must watch it against the 100-line class / short-method guidance in design-principles.md and require Extract Function on the constructor if it's crossed.
  - Deferring the general exclusion concept means a later slice (atlas-non-class-nodes or atlas-candidate-pages) will likely touch this same method again — accepted cost, named explicitly so it isn't a surprise then.
- **Fitness Function**: A class extended by 2+ mapped sibling classes in the same layer receives no ClassIndex node; each surviving subclass's AtlasNode.extends names it; a class only one subclass extends still gets its own node — verified by vitest: new packages/saturday-atlas/tests/class-index.test.ts unit cases, plus benchmarks/wdio-getters assertion that Page produces zero nodes and each of its 5 page subclasses' detail panel shows 'Extends: Page'
### Resolve the analyst's open design question: a reference to a class declared inside a test file (file.isTest === true) REDIRECTS to that file's existing test node id — computed directly in class-index.ts as `test:${declared.file.path}` (the same id testNode() in scanner.ts already produces) — rather than being dropped.
- **Rationale**: Redirect, not drop. This reuses judgeDirection's existing `to === 'test' → wrong` rule for real violations (a model class depending on a class declared inside a test file) with zero new rule logic, while the separate test-to-test suppression decision below removes same-test-layer noise (hooks.ts → world.ts). Dropping would silently lose 'Depends on/Used by' panel data with no compensating behavior — the Test Repair Contract's spirit (don't silently discard signal) applies here too even though this isn't a test file. Reversibility: Moderate (a report-panel/graph-shape contract, reversible by reverting).
- **Trade-offs**:
  - Requires ClassIndex to compute the test-node id convention itself. Decided to derive it directly from the known `test:${file.path}` format rather than threading scanner.ts's separately-built testIds map into ClassIndex — avoids a construction-order hazard, since today ClassIndex is constructed before scanner.ts builds testIds (scanner.ts:32 vs :34).
- **Fitness Function**: A reference to a class declared inside a test file resolves to that file's test node id, never to its own class node; the resulting edge is judged by the existing to==='test' rule — verified by vitest: packages/saturday-atlas/tests/class-index.test.ts + tests/rules.test.ts covering a non-test file referencing a class declared inside a *.steps.ts file; benchmarks/ye-olde-magic-shop regeneration showing exactly its two World-class red edges removed and nothing else changed
### In domain/rules.ts's buildEdges, add a guard clause that skips (continues past) any raw edge whose from and to nodes are both kind 'test', before judgeDirection is called — not a new rule module, not a change to judgeDirection itself.
- **Rationale**: A one-line guard clause inside the existing loop is the fewest-elements fix (Simple Design #4) for a graph-shape rule, which is domain/rules.ts's existing responsibility. judgeDirection's current `to === 'test' → wrong` rule stays unchanged and still fires correctly for the redirect case above.
- **Trade-offs**:
  - None beyond the guard clause itself — this is the cheapest possible fix shape for this requirement.
- **Fitness Function**: buildEdges never produces an AtlasEdge where both endpoints are kind 'test' — verified by vitest: packages/saturday-atlas/tests/rules.test.ts unit case with two distinct test nodes and a raw edge between them asserting an empty result; benchmarks/saturday-structured regeneration showing zero findings (SS-FP-1 gone) and apps/ye-olde-magic-shop losing exactly its two World-class edges
### Add an optional `extends?: string` field to the AtlasNode interface in domain/model.ts. Additive only.
- **Rationale**: Pure data shape with zero external dependencies belongs in the domain layer (Entities) per Clean Architecture guardrail #1 and ARCHITECTURE_RULES.md §I.1. Matches the existing `placedBy?: string` field's shape and purpose exactly.
- **Trade-offs**:
  - None — additive optional field, no existing consumer's shape changes.
- **Fitness Function**: AtlasNode gains `extends` as optional without breaking any existing Atlas JSON consumer or fixture — verified by tsc --strict compiles report/template.ts's new consumption of the field; existing fixture Atlas JSON (e.g. tangled-suite's) with the field absent remains schema-valid
### In scanner.ts, guard the `registeredElements(declared, index.nodes.get(index.idOf(declared))!)` call so it is skipped when `index.nodes.get(index.idOf(declared))` is undefined (an excluded base class or test-file class).
- **Rationale**: Once ClassIndex can legitimately have a declared class with no node, this existing non-null assertion becomes a crash site. A guard clause at the existing call site is the minimal fix — no new orchestration abstraction.
- **Trade-offs**:
  - None — this is a defensive guard required by the new exclusion behavior, not a design choice with competing options.
- **Fitness Function**: scanner.ts never calls registeredElements with a non-existent AtlasNode — verified by vitest: packages/saturday-atlas/tests/scanner.test.ts case with a registerElement(...) call inside an excluded base class's body, asserting the scan completes without throwing
### In report/template.ts's renderNode, add one conditional line rendering 'Extends: <name>' immediately next to the existing 'Placed by: ...' line (template.ts:395), only when AtlasNode.extends is present.
- **Rationale**: Purely additive within the established pattern — the same conditional-paragraph idiom already used for placedBy. No new component or abstraction in the outermost presentation layer.
- **Trade-offs**:
  - None — one line, same idiom as the adjacent existing field.
- **Fitness Function**: The node detail panel renders 'Extends: <name>' only when AtlasNode.extends is present, and renders nothing extra when it is absent — verified by vitest: packages/saturday-atlas/tests/render.test.ts cases with and without the field set

## Component Placement

- `File walk + test-path classification extensions` → Frameworks & Drivers layer, `packages/saturday-atlas/src/scan/source-files.ts` — Filesystem walking and extension/path matching is infrastructure glue for the scan layer; existing established pattern, purely additive.
- `ts.Program/CompilerHost construction (allowJs, resolveRelative)` → Frameworks & Drivers layer, `packages/saturday-atlas/src/scan/program.ts` — Wraps the TypeScript compiler API, an external framework dependency; kept as thin glue per ARCHITECTURE_RULES.md §I.4.
- `ClassIndex node-creation passes (base-class exclusion, test-file-class redirect, instance-export resolution)` → Interface Adapters layer, `packages/saturday-atlas/src/scan/class-index.ts` — Converts AST/checker data into the domain's AtlasNode/DeclaredClass shapes — the adapter layer's existing responsibility; extends it rather than introducing a new class.
- `registeredElements guard for excluded classes` → Interface Adapters layer, `packages/saturday-atlas/src/scan/scanner.ts` — scanner.ts already orchestrates ClassIndex and rawEdges end to end at this exact call site; the guard is a one-line defensive change, not a new responsibility.
- `Test-to-test edge suppression in buildEdges` → Entities layer, `packages/saturday-atlas/src/domain/rules.ts` — buildEdges is pure domain judgement over already-resolved nodes with zero external dependencies; a graph-shape rule belongs here, not in the adapter layer that feeds it.
- `AtlasNode.extends field` → Entities layer, `packages/saturday-atlas/src/domain/model.ts` — Pure data shape, zero external dependencies — domain layer per Clean Architecture guardrail #1.
- `renderNode 'Extends' line` → Frameworks & Drivers layer, `packages/saturday-atlas/src/report/template.ts` — HTML generation is the outermost presentation glue layer; already renders the adjacent placedBy line from the same AtlasNode.

## Bounded Context

- **Owning Context**: Saturday Atlas (Site Model Graph)
- **Context Crossings**: packages/saturday-atlas/src/report/template.ts (HTML node detail panel) consumes the new AtlasNode.extends field this slice adds to the domain layer

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [PASS] domain/rules.ts and domain/model.ts import nothing from scan/*, config/*, or report/* (Entities never depend on outer layers) — Manually verified by reading both files — the loom graph MCP tools (mcp__loom__dependencies_of etc.) were not available in this session, so this is an import read, not a graph query. domain/rules.ts imports only from './model'; domain/model.ts has zero imports. This slice's changes to both files (test-to-test suppression, the new `extends` field) stay self-contained within domain/*.
- [PASS] scan/* (Interface Adapters / Frameworks & Drivers) may depend on domain/* but never the reverse — class-index.ts, dependencies.ts, scanner.ts, program.ts, source-files.ts all import from '../domain/model' downward only; none are imported by domain/rules.ts or domain/model.ts. This slice's new ClassIndex logic stays within that existing direction.
- [PASS] report/template.ts (outermost presentation layer) consumes AtlasNode directly with no new dependency on scan/* or config/* — template.ts already reads AtlasNode.placedBy directly (template.ts:395); the new `extends` field is consumed the identical way — no new import.

## Anti-Pattern Check

- Premature generalization: not found — Deliberately rejected a generic ExclusionReason/node-exclusion abstraction for this slice's two exclusion cases (base class, test-file class) ahead of the two further cases the analyst flagged for later slices. See structural decision #3's rationale.
- God object: not found — ClassIndex gains two more private passes but stays within one cohesive responsibility (this file's declared-class bookkeeping and node creation). Flagging for code-reviewer to re-check its line count against design-principles.md's class-size guidance after the change lands.
- Leaky abstraction: not found — DeclaredClass already exposes ts.ClassDeclaration directly as a pre-existing design choice, unrelated to and not worsened by this slice.
- Shotgun surgery: not found — All three correctness fixes land inside the single class-index.ts file that already owns node creation, plus one guard line each in scanner.ts and rules.ts — not scattered across unrelated modules.

## Fitness Functions

- **Changed lines keep >=85% test coverage**
  - **Verification**: vitest: `pnpm --filter @orieken/saturday-atlas test -- --coverage` (already configured via @vitest/coverage-v8)
  - **Owner**: qa-engineer
- **wdio-getters / saturday-structured / apps/ye-olde-magic-shop / tangled-suite benchmark targets hold exactly as this slice's acceptance criteria specify**
  - **Verification**: `pnpm --filter @orieken/saturday-atlas run benchmark`; diff the regenerated benchmarks/RESULTS.md against this PR's acceptance criteria before committing it
  - **Owner**: qa-engineer
- **A class extended by 2+ mapped sibling classes in the same layer receives no ClassIndex node; a reference to a class declared in a test file redirects to that test node; buildEdges never produces a test-to-test edge**
  - **Verification**: vitest: new packages/saturday-atlas/tests/class-index.test.ts + extended tests/rules.test.ts unit cases
  - **Owner**: developer
- **Cyclomatic complexity < 7 per function in every changed file**
  - **Verification**: No ESLint config or lint script exists for @orieken/saturday-atlas today (no .eslintrc/eslint.config in the package, no "lint" script in its package.json) — until one is wired, this stays a manual check by code-reviewer.
  - **Owner**: code-reviewer
- **apps/ye-olde-magic-shop scan stays under 5s in CI**
  - **Verification**: No timing assertion exists yet for this scan in CI — until one is added this stays a manual/observed check.
  - **Owner**: devops-engineer

## Refactoring Opportunities

- Extract Function on `ClassIndex's constructor / addModelNode (class-index.ts)` — The new three-pass structure (resolve layers → determine exclusions → create nodes) risks the constructor growing long; extract each pass into its own small, named private method rather than one long constructor body.

## Developer Handoff Notes

- Test-file-declared class references REDIRECT to that file's existing test node id (`test:${file.path}`, the same id testNode() in scanner.ts already produces) rather than being dropped. Compute this id directly in class-index.ts — do not thread scanner.ts's testIds map into ClassIndex; that map is built after ClassIndex is constructed (scanner.ts:32 vs :34), which would be a construction-order hazard.
- 'Base class' means a direct `extends` relationship only (DeclaredClass.extendsName), not the transitive extends chain — matches the existing extendsChainOf usage and the Domain Dictionary's 'Base class' entry.
- Also skip .d.mts and .d.cts alongside .d.ts in source-files.ts's file-extension check — they are declaration-file siblings of .mjs/.cjs with no runtime code, same reasoning as the existing .d.ts skip. The spec didn't name them explicitly; treat this as in-scope, not a follow-up.
- Do not introduce a new 'ExclusionReason' type or generalized node-exclusion concept this slice. Handle 'base class' and 'test-file class' as two explicit, separate checks inside ClassIndex's existing node-creation pass. Revisit as a named concept only once a third exclusion reason actually lands in a later slice.
- In program.ts's resolveRelative, return the matching ts.Extension per resolved candidate (Ts/Js/Mjs/Cjs) — do not hardcode ts.Extension.Ts now that non-.ts candidates are tried.
- Guard scanner.ts's `index.nodes.get(index.idOf(declared))!` non-null assertion at the registeredElements call site — skip the call outright when the node is absent, rather than weakening the assertion elsewhere.
- DOMAIN_DICTIONARY.md already carries 'Base class' and 'Instance export' (§8) as of this run — no further dictionary edit needed for this slice.

## Open Architectural Questions

None
