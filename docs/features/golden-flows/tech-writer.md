# Documentation Report: golden-flows

---
feature: "golden-flows"
bounded_context: "Saturday Site-Centric test layer (BaseFlow) for ye-olde-magic-shop"
domain_terms: ["Flow", "BaseFlow", "BaseSite"]
files_touched: ["docs/features/README.md"]
issue_refs: ["golden-flows"]
linked_adrs: []
linked_kis: []
---

## Summary

`MagicShop.initializeFlows()` previously registered only `DrawLineFlow`, so the Site-Centric
exemplar never showed the Flow layer composing more than one journey. This chore adds
`LoginFlow` (navigate to the login page, then log in) and `CheckoutFlow` (add a product, go to
the cart, then complete the transaction), registers both in `initializeFlows()`, and exposes them
through `loginFlow`/`checkoutFlow` getters that match the existing `drawLine` getter. Each flow
has a unit test that drives it against stubbed pages and fails if a call is removed. No existing
page, site, or step-definition behavior changed.

This is the documentation pass for the second re-run of this order (2027-01-02), re-claimed after
a flaky pre-ship UI-suite result unrelated to this feature's code. Verified directly against the
current working tree: `login.flow.ts`, `checkout.flow.ts`, both spec files, and the
`magic-shop.site.ts` registration are unchanged from the prior delivery and still match every
acceptance criterion against the current (post-rename) file names and `data-testid` locators.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or under
  `apps/ye-olde-magic-shop/` (verified by search), and no changelog convention exists anywhere in
  this repo. This chore does not introduce one.
- [x] **README.md** — `apps/ye-olde-magic-shop/README.md` documents install and test-run commands
  only; it names no page, flow, or site class, so it needs no change. `docs/features/README.md`
  (the delivered-features index) already carries the `golden-flows` row pointing at
  `./golden-flows/`, matching the existing table format and the precedent set by
  `leaflet-local-tiles`. Verified against the current file: the row is present and accurate. Since
  the underlying code is unchanged from the original 2026-12-30 delivery, the row's date is left
  as-is — this re-run re-verifies the same delivery, it does not supersede it.

### Update if Applicable

- [ ] **API documentation** — N/A. No API endpoint changed.
- [ ] **Configuration docs** — N/A. No new env vars or config options.
- [x] **Architecture Decision Record** — No new ADR written. This is a purely additive,
  pattern-following change — `LoginFlow`/`CheckoutFlow` match `DrawLineFlow`'s existing shape
  exactly, confirmed against current source (`login.flow.ts`, `checkout.flow.ts`,
  `magic-shop.site.ts`), and `architecture-notes.md` found no new abstraction or layer-boundary
  question requiring one. No `docs/adr/` or `docs/adrs/` directory exists for this app;
  `architecture-notes.md` (persisted to `docs/features/golden-flows/`) is the durable record.
- [ ] **Getting started / setup guides** — N/A. No new setup steps.
- [ ] **Migration guides** — N/A. No breaking changes or database migrations.

### Code-Level Docs

- [x] `login.flow.ts` and `checkout.flow.ts` each carry a one-line doc comment above the class
  stating what the flow does ("Navigate to the login page and log in with the given credentials.";
  "Add a product to the cart, go to the cart, and complete the transaction."), matching the level
  of documentation already present on `DrawLineFlow` and the rest of this app's Site-Centric
  classes — no further docstring convention exists in this codebase to extend.
- [x] `LoginFlowParams` and `CheckoutFlowParams` are self-documenting typed interfaces (`email`,
  `password`, `addProduct?: 'first' | 'random'`); no JSDoc convention exists on sibling `*Params`
  interfaces (e.g. none on the comparable type for `DrawLineFlow`) to match, so none was added.

## Files Changed By This Report

- `docs/features/README.md` — already carries the accurate `golden-flows` row in the
  delivered-features index; no edit required this pass.

## Known Issues / Follow-ups

- QA could not run the Playwright suite (`scripts/ui-suite-in-chrome.sh`) or `npm run test:bdd`
  end-to-end in the development sandbox — no Docker daemon, `apps/mock-api` missing its `express`
  dependency, and a pre-existing TypeScript error in `features/step_definitions/checkout.steps.ts`
  unrelated to this feature. QA compensated with a whole-app `tsc --noEmit` (zero new errors) and a
  scoped `git diff` check, and independently re-ran the mutation check by hand. This gap is
  pre-existing sandbox tooling, not something this feature introduced or can close from
  `docs/features/`. The pre-ship pipeline (outside this sandbox) runs the real Playwright/Cucumber
  suites against this change; the two prior re-claims were each caused by infrastructure issues
  (Docker not running, then a flaky Cesium-globe test under concurrent pre-ship runs) unrelated to
  `golden-flows`' own code.
- QA flagged a real but out-of-scope coupling for the architect/code-reviewer: Cucumber's
  `lib/**/*.ts` require glob picks up `*.spec.ts` files (including the two new flow specs and
  `magic-shop.site.spec.ts`), so a future failing unit test in this directory would fail the BDD
  run's exit code with no scenario-level signal pointing at the cause. Fixing it means editing
  `cucumber.js` or `playwright.config.ts`, both outside `scope.paths` for this chore — recorded
  here so it isn't lost.
- No security findings (security-reviewer: threat surface nil — flows wrap existing, already
  reviewed Page methods with no new network calls, logging, or trust-boundary crossing). No bugs
  found by QA. Code review returned APPROVED with no feedback for the developer.

## Notes for DevOps

None.