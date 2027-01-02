# Context Manifest: golden-flows

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts` — Already implemented in the working tree; analyst must re-verify it against AC1 (extends BaseFlow, typed params, uses only LoginPage) since this is a re-run of an unchanged request.
- `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts` — Same re-verification as login.flow.ts, against AC1 for the checkout journey (HomePage + CartPage only, no cross-flow calls).
- `apps/ye-olde-magic-shop/lib/site/flows/draw-line.flow.ts` — AC2 requires the new flows to follow this file's shape exactly (typed Params interface, execute(params?) cast, getPage<T>) and sit beside it; it is the only pre-existing Flow in the codebase.
- `apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts` — AC3 requires both flows registered in initializeFlows() and exposed via typed getters matching the existing page-getter/drawLine pattern; this file already carries that edit, uncommitted.
- `packages/saturday-core/src/base/base-flow.ts` — Defines the BaseFlow contract AC1 rests on (extends requirement, protected getPage/getFlow); getFlow's presence on the base class shows the 'never another Flow' constraint is judgment-only, not structurally enforced — relevant to the analysis's fitness-function section.
- `apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts` — AC4 evidence: unit test driving LoginFlow against a stubbed LoginPage; analyst must confirm it asserts the exact call sequence rather than just that execute() runs.
- `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts` — AC4 evidence for CheckoutFlow, covering both the default and 'random' addProduct branches.
- `apps/ye-olde-magic-shop/lib/site/login.page.ts` — Confirms LoginFlow calls only real LoginPage methods (navigate, login) with matching signatures.
- `apps/ye-olde-magic-shop/lib/site/home.page.ts` — Confirms CheckoutFlow's addFirstProductToCart/addRandomProductToCart/goToCart calls exist on HomePage with matching signatures.
- `apps/ye-olde-magic-shop/lib/site/cart.page.ts` — Confirms CheckoutFlow's completeTransaction() call exists on CartPage with a matching signature.

## Token Budget

- **Status**: OK — ~3177 tokens, 2.6% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts` | 561 | 140 |
| `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts` | 800 | 200 |
| `apps/ye-olde-magic-shop/lib/site/flows/draw-line.flow.ts` | 924 | 231 |
| `apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts` | 2057 | 514 |
| `packages/saturday-core/src/base/base-flow.ts` | 490 | 122 |
| `apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts` | 957 | 239 |
| `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts` | 1548 | 387 |
| `apps/ye-olde-magic-shop/lib/site/login.page.ts` | 1170 | 292 |
| `apps/ye-olde-magic-shop/lib/site/home.page.ts` | 1204 | 301 |
| `apps/ye-olde-magic-shop/lib/site/cart.page.ts` | 3007 | 751 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `packages/saturday-core/src/base/base-site.ts — registerFlow/getFlow/getPage contract already demonstrated by the existing drawLine registration/getter in magic-shop.site.ts; lower marginal value than base-flow.ts for this re-run.`
- `apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts — a new test beyond what AC4 requires (AC4 asks only for each flow's own unit test against stubbed pages, not a MagicShop-level registration test); not required evidence.`
- `.claude/feature-workspace/golden-flows/implementation-notes.md — dated 2026-11-28, before the golden-test-ids/golden-site-file-names renames merged; its file names predate the current magic-shop.site.ts shape and would mislead if read as current.`
- `.claude/feature-workspace/golden-flows/qa-report.md, code-review-report.md, security-report.md, tech-writer.md, pre-ship-checks.md — all marked STALE (staleReason SPEC_CHANGED) in run-state.json from the 2026-12-30 run; superseded by this re-run, not safe analyst input.`
- `docs/features/README.md — global docs index, outside the golden-flows bounded context (change-surface/bounded-context pruning rule).`
- `apps/ye-olde-magic-shop/lib/site/reagent-map.page.ts, account.page.ts, product-details.page.ts — different bounded contexts (Expedition Planning/Reagent Map UI, Account); neither LoginFlow nor CheckoutFlow calls them.`
