---
feature: "golden-flows"
bounded_context: "Saturday Site-Centric test layer (BaseFlow) for ye-olde-magic-shop"
domain_terms: ["BaseFlow", "BaseSite", "BasePage"]
files_touched: ["apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts", "apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts", "apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts", "apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts", "apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts", "apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts", "docs/features/README.md", "docs/features/golden-flows/"]
issue_refs: ["golden-flows"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: golden-flows

## Summary

Ye Olde Magic Shop's Site layer has one Flow class (DrawLineFlow) but MagicShop.initializeFlows() registered nothing, so the exemplar never demonstrated the Flow layer. This chore adds LoginFlow and CheckoutFlow, BaseFlow subclasses that encapsulate the login journey (LoginPage.navigate + login) and the checkout journey (HomePage add-to-cart + goToCart, then CartPage.completeTransaction), registers both in initializeFlows(), exposes them through typed getters matching the page-getter pattern, and backs each with a unit test that drives it against stubbed pages. This is a second re-run: the prior attempt's design is unchanged, and re-verification against the current working tree (34 commits ahead of the previous attempt, with the golden-test-ids/golden-site-file-names renames merged) confirms login.flow.ts, checkout.flow.ts, both spec files, and the magic-shop.site.ts registration already exist and already satisfy every acceptance criterion against the current file names and data-testid locators. No behavior of the running app or its existing Playwright/Cucumber suites changes.

### Acceptance Criteria

- login.flow.ts and checkout.flow.ts MUST exist in lib/site/flows/, each extend BaseFlow, take typed parameters, and call only pages from the site, never another Flow.
  - Example: LoginFlow.execute() takes { email, password } and calls only LoginPage.navigate() and LoginPage.login(email, password).
  - Example: CheckoutFlow.execute() takes { addProduct? } and calls only HomePage (addFirstProductToCart/addRandomProductToCart, goToCart) and CartPage.completeTransaction().
- The new flows MUST follow the shape of draw-line.flow.ts and sit beside it in apps/ye-olde-magic-shop/lib/site/flows/.
  - Example: Both flows define a dedicated <Name>Params interface, implement execute(params?: Record<string, unknown>) casting via `params as unknown as XParams`, and reach pages through this.getPage<T>('pageName'), matching DrawLineFlow's pattern exactly.
- MagicShop MUST register both flows in initializeFlows() and expose each through a typed getter, the same way pages and drawLine are exposed.
  - Example: this.registerFlow('loginFlow', LoginFlow); this.registerFlow('checkoutFlow', CheckoutFlow); plus get loginFlow(): LoginFlow and get checkoutFlow(): CheckoutFlow getters.
- Each flow MUST have a unit test that drives it against stubbed pages, asserts the exact calls it makes, and fails when a call is removed from execute().
  - Example: login.flow.spec.ts asserts calls deepEqual ['navigate', 'login:email:password']; checkout.flow.spec.ts asserts the default and 'random' addProduct branches separately.
- Every new or changed function MUST have cyclomatic complexity below 7, every changed line MUST be covered by a test that can fail, and no file outside scope.paths MUST change except this run's own delivery record under docs/features/golden-flows/.

### Non-Functional Requirements

None

## Proposed Fitness Functions

- **Cyclomatic complexity of every new or changed function stays below 7**
  - **Verification**: ESLint complexity rule capped at 6 per shared/rules/typescript-conventions.md, run in the existing lint step
  - **Owner**: DevOps
- **Each flow's unit test demonstrably fails when a page call is removed from execute()**
  - **Verification**: No mutation-testing tool (StrykerJS) is wired for this app; developer manually removes one call per flow, confirms the test goes RED, restores it, and records both results in implementation-notes.md
  - **Owner**: Developer
- **A flow calls only Page methods, never another Flow**
  - **Verification**: BaseFlow exposes a protected getFlow() alongside getPage(), so nothing in the type system stops a Flow calling another Flow; code-reviewer must manually check each flow's execute() body uses only getPage()
  - **Owner**: Code Reviewer
- **Only files under apps/ye-olde-magic-shop/lib/**, apps/ye-olde-magic-shop/tests/**, and docs/** change**
  - **Verification**: git diff --name-only checked against the spec's scope.paths before the PR is opened
  - **Owner**: DevOps

## Out of Scope

- Changing step definitions (login.steps.ts, checkout.steps.ts, cart.steps.ts) to call the new flows instead of pages directly — tracked separately as golden-steps-through-site.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Saturday Site-Centric test layer (BaseFlow) for ye-olde-magic-shop
- **Context Crossings**: packages/saturday-core — consumes the existing BaseFlow/BaseSite contract (getPage/getFlow, registerFlow) without modifying it

### Domain Events (Event Storming Lite)

- **Commands**: Log in with email and password, Check out the current cart
- **Events Produced**: None
- **Owning Aggregates**: None
- **Read Models / Projections**: None

### Affected Components

- `apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts` — Already present in the working tree: BaseFlow subclass encapsulating LoginPage.navigate() + LoginPage.login(email, password); verified it calls only real LoginPage methods with matching signatures.
- `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts` — Already present: BaseFlow subclass encapsulating HomePage's add-to-cart + goToCart, then CartPage.completeTransaction(); verified against current home.page.ts and cart.page.ts method signatures.
- `apps/ye-olde-magic-shop/lib/site/flows/login.flow.spec.ts` — Already present: unit test driving LoginFlow against a stubbed loginPage, asserting the exact navigate-then-login call sequence and arguments.
- `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.spec.ts` — Already present: unit test driving CheckoutFlow against stubbed homePage/cartPage, asserting both the default ('first') and 'random' addProduct branches.
- `apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts` — Already modified, uncommitted: registers LoginFlow and CheckoutFlow in initializeFlows() and adds typed loginFlow/checkoutFlow getters alongside the existing drawLine getter.
- `apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts` — Already present, not required by AC4 but additive: verifies MagicShop resolves loginFlow and checkoutFlow via registerFlow/getFlow with no runtime error.
- `docs/features/README.md` — Already modified, uncommitted: adds the golden-flows row to the delivered-features index.
- `docs/features/golden-flows/` — Already holds the prior run's persisted pipeline artifacts; this run still needs a delivery-summary.md reflecting the re-run outcome.

### Data Model Changes

None

### API Changes

None

### New Dependencies

None

## Task List

None

### Developer Tasks

1. Re-verify login.flow.ts against LoginPage's current navigate()/login(email, password) signatures — confirmed matching; no change needed unless code-reviewer finds a regression.
2. Re-verify checkout.flow.ts against HomePage's current addFirstProductToCart()/addRandomProductToCart()/goToCart() and CartPage's current completeTransaction() signatures — confirmed matching; no change needed.
3. Re-verify magic-shop.site.ts registers both flows and exposes both getters matching the drawLine pattern — confirmed present and uncommitted; stage for commit.
4. The prior implementation-notes.md (dated 2026-11-28) predates the golden-test-ids renames and is stale: write a fresh implementation-notes.md for this re-run. Temporarily remove one call from each flow's execute(), run the corresponding spec, confirm RED, restore the call, confirm GREEN, and record both results.
5. Confirm cyclomatic complexity of login.flow.ts, checkout.flow.ts, and the magic-shop.site.ts diff stays below 7 per shared/rules/typescript-conventions.md.

### QA Tasks

1. Run `node -r ts-node/register --test apps/ye-olde-magic-shop/lib/site/flows/*.spec.ts apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts` and confirm all pass.
2. Independently repeat the RED/GREEN check for each flow's spec rather than trusting the developer's recorded evidence.
3. Run the Playwright suite via scripts/ui-suite-in-chrome.sh, one runner image at a time, waiting for each run to finish (about two minutes, 30-minute stage budget), to confirm MagicShop still constructs correctly with two more flows registered and no existing scenario regresses.
4. Run `npm run test:bdd` (Cucumber) against the same running app to confirm existing login/cart/checkout step definitions still pass unchanged.
5. Confirm via git diff --name-only that no file outside apps/ye-olde-magic-shop/lib/**, apps/ye-olde-magic-shop/tests/**, and docs/** changed.

### Tech Writer Tasks

1. Write delivery-summary.md in docs/features/golden-flows/ for this re-run, noting the exemplar now demonstrates Site → Flow → Page → Element with drawLine, loginFlow, and checkoutFlow all registered.
2. Confirm the docs/features/README.md row already added for golden-flows is accurate and dated correctly for this delivery.
3. Flag the missing vitest wiring for apps/ye-olde-magic-shop (package.json script, vitest.config.ts) as a known follow-up outside this chore's scope.

### DevOps Tasks

None

## Edge Cases and Risks

- CheckoutFlow must choose between HomePage.addFirstProductToCart() and addRandomProductToCart() when composing the flow.: Takes the choice as an optional typed parameter (addProduct?: 'first' | 'random') defaulting to 'first', mirroring draw-line.flow.ts's optional 'save' parameter — confirmed implemented this way.
- execute() receives params missing a required field.: Follows draw-line.flow.ts's existing precedent: casts via `params as unknown as XParams` with no runtime validation, so a missing field surfaces as a TypeError at first use — confirmed consistent with the established pattern, not a new defensive check.
- A flow's getter name could collide with a future page getter.: Getters are named loginFlow / checkoutFlow, not login/checkout, so they read unambiguously as Flows and never collide with a page-level getter — confirmed in magic-shop.site.ts.
- A future maintainer removes a call from inside a flow's execute().: Each flow's unit test asserts the exact call sequence against stub pages via assert.deepEqual, so removing a call fails that assertion — verification of this property is this run's developer task, since the prior recorded evidence predates the current file layout.

## Definition of Done

- login.flow.ts and checkout.flow.ts exist in apps/ye-olde-magic-shop/lib/site/flows/, each extending BaseFlow with a typed params interface — confirmed present.
- MagicShop.initializeFlows() registers both flows; magic-shop.site.ts exposes loginFlow and checkoutFlow typed getters — confirmed present, uncommitted.
- login.flow.spec.ts and checkout.flow.spec.ts exist beside the flows, drive each against stubbed pages, and are freshly verified this run to fail when a call is removed.
- Every new or changed function has cyclomatic complexity below 7.
- git diff touches only apps/ye-olde-magic-shop/lib/**, apps/ye-olde-magic-shop/tests/** (if used), and docs/** (README.md index entry plus docs/features/golden-flows/ delivery record).
- The existing Playwright suite (scripts/ui-suite-in-chrome.sh) and Cucumber suite (npm run test:bdd) pass unchanged.
- code-reviewer has approved the implementation against ARCHITECTURE_RULES.md and shared/rules/design-principles.md, specifically confirming no flow calls getFlow().
