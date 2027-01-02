---
feature: "magic-shop-playwright-lint"
bounded_context: "Test Automation"
domain_terms: []
files_touched: ["apps/ye-olde-magic-shop/eslint.config.mjs", ".github/workflows/packages.yml (build-and-test job)", "apps/ye-olde-magic-shop/package.json"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: magic-shop-playwright-lint

## Structural Decisions

### Introducing new pattern: adopt ESLint 9 flat config (eslint.config.mjs) with eslint-plugin-playwright as the lint tooling for apps/ye-olde-magic-shop, split into two rule sets — flat/recommended unmodified on tests/**, and flat/recommended with test()-block-only rules (no-standalone-expect, expect-expect, and siblings such as require-top-level-describe) turned off on features/** and lib/**.
- **Rationale**: No app or package in this monorepo has ESLint 9 flat config today. The only precedents are apps/saturday-node-cli's placeholder `"lint": "echo 'ok'"` and two packages' legacy `.eslintrc.js` files — neither is a pattern worth extending. Cucumber step definitions and Saturday Page Objects/Flows never call test(), so applying flat/recommended unmodified to features/** and lib/** would produce permanent false-positive errors on every step definition and page object in the suite; the split is required, not optional. This decision will be the template the next app's ESLint setup copies, so it is recorded as a structural decision rather than left to the developer to invent silently.
- **Trade-offs**:
  - This app now has a different lint era (flat config) than the two packages still on .eslintrc.js, until those are migrated in a separate change.
  - Two rule-set definitions to maintain instead of one, though the relaxed set is a strict subset of the strict one.
- **Fitness Function**: apps/ye-olde-magic-shop lint run (flat/recommended on tests/**, relaxed flat/recommended on features/** and lib/**) exits 0 errors on the finished change and is wired into CI — verified by pnpm --filter @orieken/ye-olde-magic-shop run lint, invoked as the 'Lint ye-olde-magic-shop' step in .github/workflows/packages.yml's build-and-test job
### Use an explicit eslint.config.mjs file extension rather than eslint.config.js plus adding "type": "module" to apps/ye-olde-magic-shop/package.json.
- **Rationale**: Confirmed apps/ye-olde-magic-shop/package.json has no `type` field today. Setting it to "module" would reinterpret every plain .js file the package resolves (e.g. cucumber.js, and anything Vite or Node loads as CommonJS by default) as ESM monorepo-wide for this package, which is a far larger blast radius than this chore needs. The .mjs extension gets unambiguous ESM parsing for the config file alone, with zero effect on any other file's module interpretation. This resolves the analyst's first open question.
- **Trade-offs**:
  - The config file extension (.mjs) is inconsistent with the rest of the package's .ts/.js files until/unless the package later adopts `"type": "module""` wholesale.
- **Fitness Function**: judgment-only — Confirmed apps/ye-olde-magic-shop/package.json has no `type` field today. Setting it to "module" would reinterpret every plain .js file the package resolves (e.g. cucumber.js, and anything Vite or Node loads as CommonJS by default) as ESM monorepo-wide for this package, which is a far larger blast radius than this chore needs. The .mjs extension gets unambiguous ESM parsing for the config file alone, with zero effect on any other file's module interpretation. This resolves the analyst's first open question.
### Exclude features/support/snippets/ts-snippets-syntax.js from every lint glob (tests/**, features/**, lib/**).
- **Rationale**: This file is a Cucumber snippet-generation template, not executable source — it contains placeholder syntax that is not valid standalone JS/TS and will fail to parse under any ESLint config. Ignoring it is a scope exclusion, not a rule relaxation, so it does not touch the Test Repair Contract.
- **Trade-offs**:
  - A genuinely broken change to this file would not be caught by lint — acceptable because the file is never executed directly, only copy-pasted as a Cucumber-generated starting point.
- **Fitness Function**: features/support/snippets/ts-snippets-syntax.js produces no parse error when the lint script runs — verified by pnpm --filter @orieken/ye-olde-magic-shop run lint exits without a parser error referencing this path
### The 'Lint ye-olde-magic-shop' CI step and the package's own `lint` script MUST invoke eslint with no `--max-warnings` flag and no `--quiet` flag, relying on ESLint's native exit-code behavior (errors exit non-zero, warnings exit 0).
- **Rationale**: AC4 requires warning-level violations (especially no-skipped-test, which approval gate 9 reserves for a human) to stay visible and non-blocking. `--max-warnings 0` or `--quiet` are the two common ways a developer accidentally turns this into a warnings-fail-the-build gate or a warnings-are-invisible gate; naming the constraint here makes the anti-pattern explicit before the developer writes the script/step instead of catching it in code review.
- **Trade-offs**:
  - Warnings can accumulate without a hard CI gate forcing their count down — this is intentional per AC4, not an oversight.
- **Fitness Function**: judgment-only — AC4 requires warning-level violations (especially no-skipped-test, which approval gate 9 reserves for a human) to stay visible and non-blocking. `--max-warnings 0` or `--quiet` are the two common ways a developer accidentally turns this into a warnings-fail-the-build gate or a warnings-are-invisible gate; naming the constraint here makes the anti-pattern explicit before the developer writes the script/step instead of catching it in code review.

## Component Placement

- `eslint.config.mjs` → tooling layer, `apps/ye-olde-magic-shop/eslint.config.mjs` — Package-local lint configuration; neutral layer per architecture-guardrails.md's layer model (config/tooling are not domain/application/adapter/framework), so it crosses no Clean Architecture boundary.
- `Lint ye-olde-magic-shop CI step` → tooling layer, `.github/workflows/packages.yml (build-and-test job)` — Follows the existing `pnpm --filter @orieken/<pkg> run <script>` invocation pattern already used for build/test steps in this job, rather than relying on the root `pnpm -r lint` aggregation, for the same reason the existing build/test steps don't rely on `pnpm -r`: explicit, individually-failing steps in CI output.
- `lint script` → tooling layer, `apps/ye-olde-magic-shop/package.json` — Mirrors the existing script pattern in this package (test:e2e, test:bdd) and is automatically picked up by the root `pnpm -r lint` aggregation for local/dev use, independent of the explicit CI step.

## Bounded Context

- **Owning Context**: Test Automation
- **Context Crossings**: DevOps / CI pipeline (.github/workflows/packages.yml)

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [NOT_APPLICABLE] Config/tooling files do not cross domain → application → adapter → framework boundaries — eslint.config.mjs and the CI step are tooling-layer, which architecture-guardrails.md treats as neutral. No mcp__loom__* graph query was run — graph tools were not invoked for this stage since the only new artifact is a lint config and a CI step, neither of which participates in the source dependency graph. Confirmed instead by reading apps/ye-olde-magic-shop's existing directory structure and package.json directly.

## Anti-Pattern Check

- Premature generalization: not found — The relaxed-vs-strict rule split is the minimum needed to make flat/recommended usable on non-test() files; no speculative shared-config package was introduced even though this could eventually be reused by other apps.
- Shotgun surgery: not found — Fixes are isolated to the 3 files the measured baseline flagged (login.page.ts, inventory.steps.ts) plus the new config/CI files; no ripple into unrelated files.

## Fitness Functions

- **apps/ye-olde-magic-shop ESLint run reports 0 errors and is enforced in CI without failing on warnings**
  - **Verification**: 'Lint ye-olde-magic-shop' step in .github/workflows/packages.yml build-and-test job running pnpm --filter @orieken/ye-olde-magic-shop run lint
  - **Owner**: DevOps
- **playwright/no-skipped-test is never disabled, downgraded, or set below 'error' severity in any ESLint config for this app**
  - **Verification**: Recommend devops-engineer add a small CI assertion: `pnpm --filter @orieken/ye-olde-magic-shop exec eslint --print-config features/step_definitions/inventory.steps.ts` piped to a check that the resolved playwright/no-skipped-test severity is 2 (error). Not yet wired — flagging as a concrete, automatable fitness function for devops-engineer rather than leaving it judgment-only, since approval gate 9 depends on this rule staying live.
  - **Owner**: DevOps

## Refactoring Opportunities

None

## Developer Handoff Notes

- login.page.ts:17 fix — replace `await this.page.goto(url, { waitUntil: 'networkidle' })` with `await this.page.goto(url); await this.page.getByTestId('email-input').waitFor();`. The condition is knowable: login() immediately fills 'email-input', so waiting for that element to be actionable is the real precondition, not network idle. State per the Test Repair Contract: before, the test could (incidentally) catch a slow-loading login page that never reaches network idle; after, it catches the login page failing to render its email input at all — a strictly more relevant failure for this page's purpose, not a weaker one.
- inventory.steps.ts:29 and :50 fix — both are `const name = await item.getByTestId('item-name').innerText(); ... expect(name).toBeTruthy();`. Replace with a web-first assertion directly on the locator: `await expect(item.getByTestId('item-name')).not.toBeEmpty();`, and drop the now-unused `name` variable (it is not read anywhere else in either step). This is a strict improvement, not a weakening: `toBeTruthy()` on an already-resolved string passes even if the text took several retries/renders to appear emptily-then-fill, since innerText() is a one-shot read; `not.toBeEmpty()` on the locator auto-retries against the live DOM, so it actually catches a product name that never renders, which the old assertion could miss on a race.
- login.page.ts:25 (`waitForTimeout(500)` with comment 'Wait for navigation or error message') is a genuine two-outcome race — success navigates away, failure shows an error — and is NOT a case with a single knowable condition. Per analysis.md's own task list and the Test Repair Contract's MAY NOT list, do not invent a fake single condition to silence this warning; either leave the waitForTimeout/no-wait-for-timeout warning in place, or — only if you want to resolve it — wait on a genuine race between the two real outcomes (e.g. `Promise.race` of a URL-change wait and an error-locator wait), and state explicitly what that would catch that the fixed sleep does not (a slow failure path) and what it would not change (both outcomes were already being asserted on by the caller after this call returns).
- account.page.ts:27,56 and the two tests/*.spec.ts waitForTimeout warnings: same rule — convert only where a real condition is discoverable from surrounding code; otherwise the warning is the correct, honest state and must stay.

## Open Architectural Questions

None
