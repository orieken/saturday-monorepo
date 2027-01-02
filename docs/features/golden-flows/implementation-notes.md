---
feature: "golden-flows"
bounded_context: ""
domain_terms: ["Flow", "BaseFlow", "BaseSite"]
files_touched: ["apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts", "apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts", "apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts", "apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts", "apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts"]
issue_refs: ["golden-flows"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: golden-flows

## Files Created

- apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts
- apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts
- apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts
- apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts

## Files Modified

- apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts

## Files Deleted

None

## Interface Design

- export interface LoginFlowParams { email: string; password: string }
- export class LoginFlow extends BaseFlow — execute(params?: Record<string, unknown>): Promise<void>, calls LoginPage.navigate() then LoginPage.login(email, password)
- export interface CheckoutFlowParams { addProduct?: 'first' | 'random' }
- export class CheckoutFlow extends BaseFlow — execute(params?: Record<string, unknown>): Promise<void>, calls HomePage.addFirstProductToCart()/addRandomProductToCart() then HomePage.goToCart() then CartPage.completeTransaction()
- MagicShop: registerFlow('loginFlow', LoginFlow) and registerFlow('checkoutFlow', CheckoutFlow) in initializeFlows(); get loginFlow(): LoginFlow and get checkoutFlow(): CheckoutFlow

## Named Refactoring Log

None

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage)
- [x] No function exceeds 30 LOC — Longest is CheckoutFlow.execute() at 11 lines
- [x] Cyclomatic complexity < 7 on all new functions — LoginFlow.execute() complexity 1; CheckoutFlow.execute() complexity 2 (single if/else); getters complexity 1
- [x] No primitive obsession — addProduct is a narrow 'first'|'random' union matching HomePage's two existing methods, not a raw string
- [x] No feature envy — Each flow calls only methods on the Page it retrieves via getPage<T>(), mirroring DrawLineFlow
- [x] No magic numbers or strings — 'loginPage'/'homePage'/'cartPage' registration keys match the existing string-keyed registerPage pattern already used throughout magic-shop.site.ts
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — Flows import only Page types and @orieken/saturday-core's BaseFlow, consistent with draw-line.flow.ts

## Simple Design Verification

- [x] Passes all tests — node -r ts-node/register --test (TS_NODE_PROJECT=tsconfig.cucumber.json) on both spec files: 3/3 passing
- [x] Reveals intention — LoginFlow/CheckoutFlow names and loginFlow/checkoutFlow getters read unambiguously as Flows, matching the spec's own naming guidance
- [x] No duplication — No shared logic duplicated; each flow sequences existing Page methods with no new helper needed
- [x] Fewest elements — No new abstraction beyond the two Params interfaces the spec requires; follows DrawLineFlow's exact existing shape

## Key Decisions

- Built packages/saturday-core's dist/ (gitignored build output, untracked) via `pnpm --filter @orieken/saturday-core run build` before running the new specs.: dist/ did not exist in this worktree, so `@orieken/saturday-core`'s types/exports were unresolvable to both tsc and ts-node. This is a local build artifact, not a scope.paths violation — git status confirms nothing under packages/ was created or modified as a tracked file.
- Ran `pnpm install --filter @orieken/ye-olde-magic-shop... --offline` to populate node_modules before testing, since the worktree had none installed.: Required to resolve workspace package symlinks (@orieken/saturday-core, etc.) for ts-node/register; resolved entirely from the local pnpm store with no network access and no lockfile changes.
- CheckoutFlow's execute() defaults to addFirstProductToCart() when addProduct is omitted or not 'random'.: Matches analysis.md task 2 and architecture-notes.md's described default; mirrors DrawLineFlow's optional 'save' parameter precedent.

## Deviations from Analysis

None

## Dependencies Added

None

## Notes for QA

- node -r ts-node/register --test (with TS_NODE_PROJECT=tsconfig.cucumber.json so ts-node compiles to CommonJS) is required to run the two new spec files — the app's default tsconfig.json uses ESM output which ts-node/register's require() hook can't load.
- Mutation check performed manually: removed LoginPage.navigate() from LoginFlow and HomePage.goToCart() from CheckoutFlow, reran both spec files — all 3 tests (login, checkout-default, checkout-random) went RED with exact-sequence diffs; restored both calls and reran — all 3 green again. Please independently re-verify per analysis.md QA task 3.
- packages/saturday-core/dist/ must be built (`pnpm --filter @orieken/saturday-core run build`) before these specs — or any other code importing @orieken/saturday-core in this app — will resolve, since the worktree had no dist/ and no node_modules installed at all.
- Existing Playwright suite (scripts/ui-suite-in-chrome.sh) and `npm run test:bdd` were not run by the developer — they need a running app server, which is a QA-stage task per analysis.md QA tasks 1-2. The code changes only add two new flow registrations to initializeFlows(); no existing Page or Site behavior was altered.
- No ESLint/complexity tool is wired for this app (confirmed absent), so the complexity fitness function was verified by manual inspection only, consistent with architecture-notes.md's Open Architectural Questions.

## Notes for DevOps

None
