---
feature: "golden-flows"
bounded_context: ""
domain_terms: []
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: golden-flows

## LoginFlow and CheckoutFlow are flows that only call pages, never another flow

Verifies: login.flow.ts and checkout.flow.ts MUST exist in lib/site/flows/, each extend BaseFlow, take typed parameters, and call only pages from the site, never another Flow.

```gherkin
Scenario: LoginFlow and CheckoutFlow are flows that only call pages, never another flow
  Given the site's flow layer follows the established BaseFlow contract
  When a test author inspects LoginFlow and CheckoutFlow
  Then both LoginFlow and CheckoutFlow extend BaseFlow
  And both declare a dedicated typed parameters interface for execute()
  And execute() calls only methods reached through this.getPage<T>('pageName'), never another Flow
```

## CheckoutFlow defaults to adding the first product when addProduct is omitted

Verifies: CheckoutFlow.execute() takes { addProduct? } and calls only HomePage (addFirstProductToCart/addRandomProductToCart, goToCart) and CartPage.completeTransaction().

```gherkin
Scenario: CheckoutFlow defaults to adding the first product when addProduct is omitted
  Given checkoutFlow is available on the site
  When a test author calls checkoutFlow.execute() with no addProduct parameter
  Then the flow calls HomePage.addFirstProductToCart()
  And the flow does not call HomePage.addRandomProductToCart()
  And the flow goes to the cart and calls CartPage.completeTransaction()
```

## CheckoutFlow adds a random product when addProduct is 'random'

Verifies: CheckoutFlow.execute() takes { addProduct? } and calls only HomePage (addFirstProductToCart/addRandomProductToCart, goToCart) and CartPage.completeTransaction().

```gherkin
Scenario: CheckoutFlow adds a random product when addProduct is 'random'
  Given checkoutFlow is available on the site
  When a test author calls checkoutFlow.execute({ addProduct: 'random' })
  Then the flow calls HomePage.addRandomProductToCart()
  And the flow does not call HomePage.addFirstProductToCart()
  And the flow goes to the cart and calls CartPage.completeTransaction()
```

## LoginFlow drives a login using only LoginPage

Verifies: LoginFlow.execute() takes { email, password } and calls only LoginPage.navigate() and LoginPage.login(email, password).

```gherkin
Scenario: LoginFlow drives a login using only LoginPage
  Given loginFlow is available on the site
  When a test author calls loginFlow.execute({ email, password })
  Then the flow calls LoginPage.navigate()
  And the flow calls LoginPage.login(email, password)
  And the flow calls no page or flow other than LoginPage
```

## New flows follow the established DrawLineFlow authoring pattern

Verifies: Both flows define a dedicated <Name>Params interface, implement execute(params?: Record<string, unknown>) casting via `params as unknown as XParams`, and reach pages through this.getPage<T>('pageName'), matching DrawLineFlow's pattern exactly.

```gherkin
Scenario: New flows follow the established DrawLineFlow authoring pattern
  Given draw-line.flow.ts already defines the flow-authoring pattern for this site
  When a developer compares LoginFlow and CheckoutFlow against DrawLineFlow
  Then each new flow sits beside draw-line.flow.ts in lib/site/flows/
  And each new flow defines its own <Name>Params interface and casts params the same way DrawLineFlow does
  And each new flow resolves its pages through this.getPage<T>('pageName') exactly as DrawLineFlow does
```

## MagicShop exposes loginFlow and checkoutFlow as typed flows

Verifies: this.registerFlow('loginFlow', LoginFlow); this.registerFlow('checkoutFlow', CheckoutFlow); plus get loginFlow(): LoginFlow and get checkoutFlow(): CheckoutFlow getters.

```gherkin
Scenario: MagicShop exposes loginFlow and checkoutFlow as typed flows
  Given MagicShop.initializeFlows() runs during site construction
  When a test author accesses site.loginFlow or site.checkoutFlow
  Then site.loginFlow returns the instance registered as 'loginFlow' and is typed LoginFlow
  And site.checkoutFlow returns the instance registered as 'checkoutFlow' and is typed CheckoutFlow
  And neither getter's name collides with any page-level getter on the site
```

## Each flow's test fails when a call is removed from execute()

Verifies: login.flow.spec.ts asserts calls deepEqual ['navigate', 'login:email:password']; checkout.flow.spec.ts asserts the default and 'random' addProduct branches separately.

```gherkin
Scenario: Each flow's test fails when a call is removed from execute()
  Given login.flow.spec.ts and checkout.flow.spec.ts drive each flow against stubbed pages
  When a maintainer removes a call from a flow's execute()
  Then the corresponding spec's assertion on the exact recorded call sequence fails
```

## Delivery stays within its complexity, coverage, and file-scope budget

Verifies: Every new or changed function MUST have cyclomatic complexity below 7, every changed line MUST be covered by a test that can fail, and no file outside scope.paths MUST change except this run's own delivery record under docs/features/golden-flows/.

```gherkin
Scenario: Delivery stays within its complexity, coverage, and file-scope budget
  Given the changed files are limited to lib/site/flows, magic-shop.site.ts, and docs
  When the pipeline measures complexity and coverage on the changed lines and diffs the file list
  Then every new or changed function has cyclomatic complexity below 7
  And every changed line is covered by a test that can fail
  And git diff touches no file outside scope.paths except this run's own delivery record under docs/features/golden-flows/
```
