---
feature: "golden-flows"
bounded_context: "Saturday Site-Centric test layer (BaseFlow) for ye-olde-magic-shop"
domain_terms: ["BaseFlow"]
files_touched: ["apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts", "apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: golden-flows

## Structural Decisions

### LoginFlow and CheckoutFlow are implemented as direct BaseFlow subclasses placed in apps/ye-olde-magic-shop/lib/site/flows/, sitting beside draw-line.flow.ts and copying its shape exactly: a dedicated <Name>Params interface, execute(params?: Record<string, unknown>) with a single `params as unknown as XParams` cast, and page access exclusively through this.getPage<T>('pageName').
- **Rationale**: draw-line.flow.ts already established the Flow-layer pattern for this app. Introducing a second shape for the same layer (e.g. a constructor-injected params object, or a different page-access mechanism) would create two conventions where one is sufficient — this is the 'no meaningful fitness exists to prefer a new pattern over the existing one' case, so the existing pattern wins outright rather than being flagged as an alternative.
- **Trade-offs**:
  - The `params as unknown as XParams` cast is not type-checked against the caller at compile time — a caller passing the wrong shape fails at runtime inside execute(), not at the call site. This is an existing cost of the BaseFlow contract itself (inherited from draw-line.flow.ts), not a new cost introduced by this feature.
- **Fitness Function**: Every Flow subclass's execute() body matches the established shape: typed Params interface, single cast, page access only via this.getPage<T>() — verified by No automated structural check exists for this (BaseFlow's execute signature is deliberately loose). Verified manually this run by reading login.flow.ts and checkout.flow.ts against draw-line.flow.ts line by line — both match. Left as judgment-only for future Flow additions; code-reviewer is the enforcement point per the analyst's architecturalFlags.
### Both flows are registered in MagicShop.initializeFlows() via this.registerFlow(key, FlowClass) and exposed through typed getters (get loginFlow(), get checkoutFlow()) that call this.getFlow<T>(key), matching the existing drawLine getter exactly.
- **Rationale**: BaseSite's registerFlow/getFlow contract is the only sanctioned way to expose a Flow from a Site — MagicShop already uses it for drawLine, so following it for the two new flows keeps Site, Flow, and Page resolution uniform and keeps MagicShop's public surface consistent (every Flow reachable the same way).
- **Trade-offs**:
  - Each new Flow requires one registerFlow call and one getter — boilerplate that scales linearly with Flow count. Acceptable at this scale (3 flows); if this grows large, a registration-table helper could replace the repeated getters, but that is premature for 3 entries.
- **Fitness Function**: MagicShop.initializeFlows() registers every Flow the site exposes, and every registered Flow has a matching typed getter — verified by magic-shop.site.spec.ts resolves both loginFlow and checkoutFlow via getFlow() and asserts no runtime error — this is a real fitness function already written (additively) by the developer stage, confirmed present in the working tree.
### A Flow may call only Page methods (via getPage<T>()), never another Flow (via getFlow<T>()), is enforced as judgment-only, not structurally — BaseFlow exposes getFlow() as `protected`, which makes it callable from any Flow subclass including LoginFlow and CheckoutFlow. No lint rule or type constraint currently prevents a Flow from calling getFlow().
- **Rationale**: This is an existing gap in @orieken/saturday-core's BaseFlow contract (not introduced by this feature) — flagged in the analyst's architecturalFlags. Closing it structurally (e.g. giving BaseFlow a Flow-facing subclass that only exposes getPage()) would mean modifying or extending the shared saturday-core package, which is out of this chore's scope (scope.paths is apps/ye-olde-magic-shop/** and docs/** only) and would affect every app that extends BaseFlow, not just this one.
- **Trade-offs**:
  - Leaves a real compositional rule (Flows stay Page-only, never Flow-calling-Flow, to avoid hidden nested-journey complexity) unenforced by the compiler. A future Flow could call another Flow and nothing would catch it except code review.
- **Fitness Function**: A Flow's execute() body calls only this.getPage<T>(), never this.getFlow<T>() — verified by No compiler or lint enforcement exists. code-reviewer manually inspects execute() bodies for getFlow() calls, as already specified in the analyst's proposedFitnessFunctions. Recorded here as judgmentOnly because closing it structurally is a saturday-core change outside this feature's scope — worth a future architecture decision in that package, not this one.

## Component Placement

- `LoginFlow` → Flow (Site-Centric orchestration layer, above Page, below Site) layer, `apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts` — App-specific journey (not reusable across apps), so it stays in the app under test per the Saturday layer-placement rule, beside the existing draw-line.flow.ts.
- `CheckoutFlow` → Flow (Site-Centric orchestration layer, above Page, below Site) layer, `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts` — Same placement rationale as LoginFlow — app-specific multi-page journey, not a reusable core primitive.

## Bounded Context

- **Owning Context**: Saturday Site-Centric test layer (BaseFlow) for ye-olde-magic-shop
- **Context Crossings**: packages/saturday-core — consumes the existing BaseFlow/BaseSite contract (getPage/getFlow, registerFlow) read-only; no change to saturday-core itself

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [PASS] Flow layer (lib/site/flows/) may depend on Page layer (lib/site/*.page.ts) and @orieken/saturday-core, never the reverse, and never on another Flow — Checked by reading imports directly — the mcp__loom__* graph tools are not registered in this session (no loom MCP server available), so this is the documented fallback, not a graph query. login.flow.ts imports only BaseFlow and LoginPage's type; checkout.flow.ts imports only BaseFlow, HomePage's and CartPage's types. Neither imports another Flow or anything from outside lib/site/.
- [PASS] MagicShop (Site layer) depends only on Page and Flow classes it registers, never reaches into a Flow's internals — magic-shop.site.ts imports LoginFlow/CheckoutFlow only as constructors passed to registerFlow and as getFlow<T>() type parameters — no internal access.

## Anti-Pattern Check

- Premature generalization: not found — No new abstraction was introduced — both flows reuse BaseFlow exactly as draw-line.flow.ts already does.
- God object: not found — MagicShop.initializeFlows()/getters grow linearly and stay declarative; no logic beyond registration lives on the Site class.
- Shotgun surgery: not found — Adding a Flow touches exactly two places (one new flow file + one registration/getter pair in magic-shop.site.ts), consistent with the existing drawLine addition.
- Leaky abstraction: not found — Flows expose only execute(params); callers never need to know LoginPage/HomePage/CartPage internals.

## Fitness Functions

- **Cyclomatic complexity of every new or changed function stays below 7**
  - **Verification**: ESLint complexity rule capped at 6 (shared/rules/typescript-conventions.md), run in the existing lint step
  - **Owner**: DevOps
- **Only files under apps/ye-olde-magic-shop/lib/**, apps/ye-olde-magic-shop/tests/**, and docs/** change**
  - **Verification**: git diff --name-only checked against the spec's scope.paths before the PR is opened
  - **Owner**: DevOps
- **MagicShop resolves loginFlow and checkoutFlow via getFlow() with no runtime error**
  - **Verification**: magic-shop.site.spec.ts (already present in the working tree)
  - **Owner**: DevOps
- **Each flow's unit test demonstrably fails when a page call is removed from execute()**
  - **Verification**: No mutation-testing tool is wired for this app; developer manually removes one call per flow, confirms RED, restores it, confirms GREEN, and records both results in implementation-notes.md
  - **Owner**: Developer

## Refactoring Opportunities

None

## Developer Handoff Notes

- No structural changes required — login.flow.ts, checkout.flow.ts, both spec files, and the magic-shop.site.ts registration/getters already match the DrawLineFlow pattern exactly and are correctly placed. This stage's job was verification, not construction.
- The one open structural gap (BaseFlow.getFlow() being protected rather than Page-only-accessible) is a saturday-core contract issue, out of this chore's scope — do not attempt to fix it here; code-reviewer checks execute() bodies manually instead.
- Proceed straight to code-reviewer; re-verify complexity and the mutation-style manual RED/GREEN check called for in the analyst's developerTasks, since those are judgment-only fitness functions this stage cannot execute.

## Open Architectural Questions

None
