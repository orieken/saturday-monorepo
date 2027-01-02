---
feature: "golden-flows"
bounded_context: ""
domain_terms: []
files_touched: ["apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# QA Report: golden-flows

## Test Files Created

- apps/ye-olde-magic-shop/lib/site/magic-shop.site.spec.ts

## Test Files Modified

None

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 5/5
- Total new tests: 4
- Statement coverage, lowest unit: **78.3%** (`apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts`)
  - `apps/ye-olde-magic-shop/lib/site/flows/login.flow.ts`: 100.0%
  - `apps/ye-olde-magic-shop/lib/site/flows/checkout.flow.ts`: 100.0%
  - `apps/ye-olde-magic-shop/lib/site/magic-shop.site.ts`: 78.3%

## Test Results

- Passed: 4
- Failed: 0
- Skipped: 0

## Accessibility Check

None

## Bugs Found

None

## Known Gaps

- QA tasks 1-2 (analysis.md): run scripts/ui-suite-in-chrome.sh and npm run test:bdd to confirm no regression: Could not execute end-to-end in this sandbox: no Docker daemon is available (blocks the runner-image Playwright suite), apps/mock-api is missing its 'express' dependency (blocks a live app server), and features/step_definitions/checkout.steps.ts has a pre-existing TypeScript error ('page' does not exist on TestWorld) that already blocks cucumber-js's own type-check, independent of this feature. None of these are caused by golden-flows and none fall under its scope.paths. Compensating verification performed instead: `tsc --noEmit` on the whole app shows zero new errors attributable to login.flow.ts, checkout.flow.ts, magic-shop.site.spec.ts, or magic-shop.site.ts (all remaining errors are pre-existing, in unrelated files); `git diff` is confined to apps/ye-olde-magic-shop/lib/** and docs/features/golden-flows/**; and the only change to existing site behavior is two additive registerFlow() calls in initializeFlows(), which do not alter any Page.
- New unit tests stay isolated from the Cucumber BDD run: cucumber.js's require glob ('lib/**/*.ts') picks up login.flow.spec.ts, checkout.flow.spec.ts, and magic-shop.site.spec.ts, so any `npm run test:bdd` invocation requires these node:test files as a side effect and executes their test() cases inside the Cucumber process. Verified experimentally that a failing node:test case loaded this way sets the host process's exit code to 1 — i.e. a future regression in one of these unit tests would fail the unrelated BDD run with no scenario-level signal pointing at the cause. All three files pass today, so there is no active breakage, but the coupling is real. The fix is a change to cucumber.js's require glob or playwright.config.ts's testMatch (to exclude *.spec.ts from one or route it correctly in the other) — both files sit outside apps/ye-olde-magic-shop/lib/**, apps/ye-olde-magic-shop/tests/**, and docs/features/golden-flows/**, so it is outside this run's scope.paths. Flagging for architect/code-reviewer to decide where Saturday-flow unit tests should live going forward.

## Notes for Tech Writer

- magic-shop.site.ts's measured 78.26% statement coverage is file-wide, not golden-flows-specific: the two new registerFlow() calls and the two new getters (loginFlow, checkoutFlow) this feature added are 100% covered by the new magic-shop.site.spec.ts. The uncovered lines are five pre-existing getters (productDetailsPage, loginPage, accountPage, reagentMapPage, drawLine) this feature did not touch.
- Building packages/saturday-playwright-cesium's dist/ (gitignored build output, not a tracked source change) was required in this worktree before anything importing draw-line.flow.ts — directly, or transitively through magic-shop.site.ts — would type-check or load under ts-node/register. Same situation the developer already hit and resolved for @orieken/saturday-core's dist/.
- Mutation check independently re-verified (not just trusted from developer's notes): removed LoginPage.navigate() from LoginFlow and HomePage.goToCart() from CheckoutFlow, reran all three flow specs — all went RED with exact-sequence diffs; restored both calls, reran — all green again, byte-identical to the developer's originals.
