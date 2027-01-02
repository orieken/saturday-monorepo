---
feature: "magic-shop-playwright-lint"
bounded_context: "Test Automation"
domain_terms: ["Test Automation"]
files_touched: ["apps/ye-olde-magic-shop/package.json", "apps/ye-olde-magic-shop/eslint.config.mjs", "apps/ye-olde-magic-shop/lib/site/login.page.ts", "apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts", "apps/ye-olde-magic-shop/lib/site/account.page.ts", ".github/workflows/packages.yml", "pnpm-lock.yaml", "docs/features/magic-shop-playwright-lint/"]
issue_refs: ["intake/magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: magic-shop-playwright-lint

## Summary

This chore adds ESLint 9 flat-config linting with eslint-plugin-playwright to apps/ye-olde-magic-shop, the only app in the monorepo without any ESLint setup. The plugin's flat/recommended rule set runs on tests/**, and a relaxed variant (with test()-block-only rules like no-standalone-expect and expect-expect turned off) runs on features/** and lib/**, since Cucumber step definitions and Saturday Page Objects never call test() directly. The 3 real rule violations found in the measured baseline (2 prefer-web-first-assertions in step definitions, 1 no-networkidle in the login page) get fixed in source code, not silenced by config, under the Test Repair Contract's no-assertion-weakening discipline. A new CI step enforces the lint going forward without failing the build on warnings, preserving no-skipped-test as a gate a human must approve to bypass (approval gate 9).

### Acceptance Criteria

- Running `pnpm --filter @orieken/ye-olde-magic-shop run lint` MUST run eslint-plugin-playwright's flat/recommended config on tests/**, and the same config with no-standalone-expect, expect-expect, and the test()-block-only rules turned off on features/** and lib/**.
  - Example: tests/**/*.ts uses flat/recommended unmodified
  - Example: features/**/*.ts and lib/**/*.ts use flat/recommended with no-standalone-expect, expect-expect, and other test()-block-only rules disabled, because Cucumber step definitions and Page Objects are not test() blocks
- The lint run MUST report 0 errors on the finished change.
  - Example: Fix the 2 prefer-web-first-assertions errors in features/step_definitions/inventory.steps.ts by replacing expect(name).toBeTruthy() checks on an already-resolved innerText() value with a web-first assertion
  - Example: Fix the 1 no-networkidle error in lib/site/login.page.ts by replacing waitUntil: 'networkidle' in navigate() with a web-first wait
- Every fix to a test or page file MUST follow the Test Repair Contract: no assertion removed or weakened, and each fix states what the test could catch before the fix and what it can catch after.
  - Example: A waitForTimeout call becomes a wait for an explicit condition only when that condition is knowable from the surrounding code
  - Example: Where no condition is knowable, the waitForTimeout call and the no-wait-for-timeout warning stay in place rather than being silenced
- Warning-level rule violations MUST stay visible in the lint output and MUST NOT fail the lint run or the CI step.
  - Example: no-skipped-test MUST NEVER be disabled, downgraded, or suppressed by config, because marking a test skipped is a human decision under approval gate 9
- The build-and-test job in .github/workflows/packages.yml MUST add a 'Lint ye-olde-magic-shop' step that fails the job only on ESLint errors, not on warnings.
- Every scenario and test that passed before this change MUST still pass after it.
  - Example: pnpm --filter @orieken/ye-olde-magic-shop run test:bdd passes with the same scenario count
  - Example: pnpm --filter @orieken/ye-olde-magic-shop run test:e2e passes with the same spec count
- The pnpm-lock.yaml diff MUST stay limited to the ye-olde-magic-shop importer entry and the new eslint / eslint-plugin-playwright packages.

### Non-Functional Requirements

None

## Proposed Fitness Functions

- **Playwright test smells (fixed waits, conditional branches in tests, assertion-free tests, standalone expects) are caught automatically instead of relying on manual review**
  - **Verification**: eslint-plugin-playwright flat/recommended run via `pnpm --filter @orieken/ye-olde-magic-shop run lint`, wired as the 'Lint ye-olde-magic-shop' step in .github/workflows/packages.yml's build-and-test job, which fails the build on ESLint errors only
  - **Owner**: DevOps

## Out of Scope

- Atlas-based smell detection changes — this is quick win 1 of 2 from the tooling plan; Atlas changes are a separate intake
- Fixing the no-wait-for-timeout warnings in tests/map.spec.ts and tests/reagent-map-pan-zoom.spec.ts, the no-conditional-in-test warnings in tests/example.spec.ts, tests/heatmap.spec.ts, and tests/reagent-map-feature-flag.spec.ts, or the 7 'others' warnings (prefer-to-have-count, prefer-hooks-in-order, prefer-to-have-length, expect-expect, no-skipped-test) — these stay as warnings, not required fixes
- features/support/snippets/ts-snippets-syntax.js — does not parse as a module; explicitly ignored per the spec
- ESLint configuration for any other app or package in the monorepo
- Changing the lint setup of packages/saturday-playwright-k6-exporter or any other legacy .eslintrc.cjs config

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Test Automation
- **Context Crossings**: DevOps / CI pipeline (.github/workflows/packages.yml)

### Domain Events (Event Storming Lite)

- **Commands**: None
- **Events Produced**: None
- **Owning Aggregates**: None
- **Read Models / Projections**: None

### Affected Components

- `apps/ye-olde-magic-shop/package.json` — Add eslint and eslint-plugin-playwright as devDependencies and add a `lint` script; picked up automatically by the root `pnpm -r lint` aggregation
- `apps/ye-olde-magic-shop/eslint.config.mjs` — New ESLint 9 flat config file: flat/recommended on tests/**, relaxed variant (no-standalone-expect, expect-expect, and other test()-block rules off) on features/** and lib/**, with features/support/snippets/ts-snippets-syntax.js ignored. .mjs avoids needing to add "type": "module" to package.json
- `apps/ye-olde-magic-shop/lib/site/login.page.ts` — Fix no-networkidle error at line 17 (waitUntil: 'networkidle') and evaluate whether the no-wait-for-timeout warning at line 25 has a knowable wait condition
- `apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts` — Fix the 2 prefer-web-first-assertions errors at lines 29 and 50 (expect(name).toBeTruthy() on an already-resolved innerText() value)
- `apps/ye-olde-magic-shop/lib/site/account.page.ts` — Two no-wait-for-timeout warnings at lines 27 and 56 stay as warnings unless a real wait condition is discoverable; demonstrates the relaxed lib/** config must still lint this file without errors
- `.github/workflows/packages.yml` — Add a 'Lint ye-olde-magic-shop' step to the build-and-test job, matching the existing `pnpm --filter` invocation pattern, failing only on ESLint errors
- `pnpm-lock.yaml` — Lockfile diff from the two new devDependencies; AC requires the diff stay scoped to the magic-shop importer and the new packages
- `docs/features/magic-shop-playwright-lint/` — Permanent record of this delivery, written by tech-writer after the pipeline completes

### Data Model Changes

None

### API Changes

None

### New Dependencies

- eslint (apps/ye-olde-magic-shop devDependency, ^9.39.5 or newer compatible ESLint 9)
- eslint-plugin-playwright (apps/ye-olde-magic-shop devDependency, ^2.12.3 or newer compatible)

## Task List

None

### Developer Tasks

1. Add eslint and eslint-plugin-playwright as devDependencies in apps/ye-olde-magic-shop/package.json, at or above the measured baseline versions (eslint 9.39.5, eslint-plugin-playwright 2.12.3)
2. Create apps/ye-olde-magic-shop/eslint.config.mjs: apply eslint-plugin-playwright's flat/recommended to tests/**/*.ts; apply the same config to features/**/*.ts and lib/**/*.ts with no-standalone-expect, expect-expect, and other test()-block-only rules turned off, since Cucumber steps and Page Objects never call test()
3. Ignore features/support/snippets/ts-snippets-syntax.js in the flat config's file globs, since it does not parse as a module
4. Add a `lint` script to apps/ye-olde-magic-shop/package.json that runs eslint across tests/, features/, and lib/
5. Fix the no-networkidle error in apps/ye-olde-magic-shop/lib/site/login.page.ts:17 by replacing waitUntil: 'networkidle' with a web-first wait, stating per the Test Repair Contract what the test could and could not catch before and after
6. Fix the 2 prefer-web-first-assertions errors in apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts (lines 29, 50) by replacing expect(name).toBeTruthy() on a resolved innerText() value with a web-first assertion, stating what the test could and could not catch before and after
7. For each no-wait-for-timeout warning (lib/site/account.page.ts:27,56, lib/site/login.page.ts:25, tests/map.spec.ts, tests/reagent-map-pan-zoom.spec.ts), replace waitForTimeout with a wait for an explicit condition only where that condition is knowable from the surrounding code; otherwise leave the warning in place
8. Run `pnpm --filter @orieken/ye-olde-magic-shop run lint` and confirm 0 errors remain and no warning was silenced, only converted where a real condition was found

### QA Tasks

1. Run the full existing suite (`pnpm --filter @orieken/ye-olde-magic-shop run test:bdd` and `run test:e2e`) before and after the change to confirm every scenario and test that passed before still passes
2. Verify no assertion was removed or weakened in login.page.ts or inventory.steps.ts against the Test Repair Contract's MAY/MAY NOT list
3. Verify no-skipped-test is not disabled, downgraded, or suppressed anywhere in the new eslint.config.mjs

### Tech Writer Tasks

1. Document the new `pnpm --filter @orieken/ye-olde-magic-shop run lint` command and the flat/recommended vs. relaxed features/**+lib/** config split in docs/features/magic-shop-playwright-lint/

### DevOps Tasks

1. Add a 'Lint ye-olde-magic-shop' step to the build-and-test job in .github/workflows/packages.yml, running `pnpm --filter @orieken/ye-olde-magic-shop run lint`, that fails the job on ESLint errors only
2. Confirm the pnpm-lock.yaml diff after `pnpm install` stays limited to the ye-olde-magic-shop importer entry and the new eslint / eslint-plugin-playwright packages — note for the human gate that this CI step is itself approval gate 7 (wiring a new fitness function)

## Edge Cases and Risks

- features/support/snippets/ts-snippets-syntax.js does not parse as a valid module: Exclude it from the ESLint flat config's file globs / ignores list rather than trying to make it parse
- A no-wait-for-timeout warning has no discoverable wait condition in the surrounding code: Leave the waitForTimeout call and the warning in place; do not invent a plausible-looking condition just to silence the warning, per the Test Repair Contract
- Cucumber step definitions call expect() outside a test() block, which no-standalone-expect and expect-expect assume exists: Turn those test()-block-only rules off for features/** and lib/** in the flat config, since Cucumber steps and Page Objects are never test() blocks — this is sanctioned config, not a masked failure
- pnpm install resolves eslint/eslint-plugin-playwright against versions already used elsewhere in the monorepo (e.g. packages/saturday-playwright-k6-exporter's legacy .eslintrc.cjs setup): Let pnpm's normal hoisting/dedup run; only verify the resulting lockfile diff stays scoped to the magic-shop importer and the two new packages, not that hoisting is avoided entirely

## Definition of Done

- `pnpm --filter @orieken/ye-olde-magic-shop run lint` runs and reports 0 errors
- All warnings identified in the measured baseline remain visible and do not fail the lint run, except any waitForTimeout converted to a condition-based wait with stated before/after coverage
- no-skipped-test is enabled and not suppressed anywhere in the config
- 'Lint ye-olde-magic-shop' step exists in .github/workflows/packages.yml's build-and-test job and fails only on ESLint errors
- Every scenario and test that passed before this change still passes
- pnpm-lock.yaml diff is limited to the ye-olde-magic-shop importer and the new eslint/eslint-plugin-playwright packages
- Each test/page fix states, per the Test Repair Contract, what it could catch before and after, with source-code evidence
