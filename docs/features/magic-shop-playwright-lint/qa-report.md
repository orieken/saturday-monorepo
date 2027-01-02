---
feature: "magic-shop-playwright-lint"
bounded_context: ""
domain_terms: []
files_touched: ["apps/ye-olde-magic-shop/tests/eslint-config.spec.ts", "apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts", "apps/ye-olde-magic-shop/lib/site/login.page.ts"]
issue_refs: ["magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

# QA Report: magic-shop-playwright-lint

## Test Files Created

- apps/ye-olde-magic-shop/tests/eslint-config.spec.ts

## Test Files Modified

- apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts
- apps/ye-olde-magic-shop/lib/site/login.page.ts

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 6/7
- Total new tests: 4

## Test Results

- Passed: 55
- Failed: 0
- Skipped: 0

## Accessibility Check

- No UI markup, component, or page-structure change in this feature — it is ESLint config plus two test/page-object fixes. No new or changed DOM elements to check for keyboard reachability, labels, or color-only state. Skipped as not applicable.

## Bugs Found

None

## Known Gaps

- The build-and-test job in .github/workflows/packages.yml MUST add a 'Lint ye-olde-magic-shop' step that fails the job only on ESLint errors, not on warnings.: CI wiring is devops-engineer's stage, sequenced after tech-writer in this pipeline — not yet reached. Confirmed via git diff that .github/workflows/packages.yml is untouched as of this QA pass. The underlying behavior this step needs (lint exits 0 on warnings, nonzero only on errors) is verified: `pnpm --filter @orieken/ye-olde-magic-shop run lint` exits 0 with 17 warnings, 0 errors.

## Notes for Tech Writer

- New regression test: apps/ye-olde-magic-shop/tests/eslint-config.spec.ts. It loads eslint.config.mjs through ESLint's own calculateConfigForFile API (not by re-parsing the file) and asserts: tests/** keeps every test()-block-only playwright rule at flat/recommended's own severity; features/** and lib/** turn all of those rules off; and playwright/no-skipped-test stays enabled (severity > 0) in all three globs. Verified it can fail: temporarily disabling no-skipped-test in the config turned the fourth test red, then the config was restored.
- Lint command verified: `pnpm --filter @orieken/ye-olde-magic-shop run lint` → 0 errors, 17 warnings, exit code 0. The 17 warnings match the developer's measured baseline exactly, including the pre-existing playwright/no-skipped-test warning on tests/reagent-map-visual.spec.ts:21 (a conditional `.skip()` gated on RUNNER_VARIANT, pre-existing and unrelated to this feature).
- Regression check: `pnpm --filter @orieken/ye-olde-magic-shop run test:bdd` → 16 scenarios, 85 steps, all passed (matches pre-change baseline). `run test:e2e` → 39 passed (the pre-change baseline of 35, plus the 4 new eslint-config.spec.ts tests); 0 failed, 0 skipped.
- Test Repair Contract review of the two non-config fixes: inventory.steps.ts replaced `const name = await item.getByTestId('item-name').innerText(); expect(name).toBeTruthy();` with `await expect(item.getByTestId('item-name')).not.toBeEmpty();` in both affected step definitions — before, a one-shot read with no retry that a transient empty string could pass only by timing luck; after, a retrying web-first assertion on the same element that waits for non-empty text before failing. No assertion was removed; the price assertion on the next line is untouched. login.page.ts's navigate() replaced `page.goto(url, { waitUntil: 'networkidle' })` with `page.goto(url)` followed by `page.getByTestId('email-input').waitFor()` — before, networkidle can resolve before the login form has rendered (no DOM guarantee); after, navigate() only returns once the email input is actually present, which is strictly more specific. Neither change weakens or removes a check.
- Fixture hygiene: test:e2e's checkout test mutates apps/mock-api/data/orders.json at runtime; this was reverted after each run via `git checkout -- apps/mock-api/data/orders.json` and confirmed clean (git status shows no diff there) before reporting this pass.
