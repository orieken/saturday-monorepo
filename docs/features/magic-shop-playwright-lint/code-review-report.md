---
feature: "magic-shop-playwright-lint"
bounded_context: ""
domain_terms: ["Test Automation"]
files_touched: ["apps/ye-olde-magic-shop/eslint.config.mjs"]
issue_refs: ["intake/magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

# Code Review: magic-shop-playwright-lint

## Overall Status

**APPROVED**

## Design Narrative

The developer added a single ESLint 9 flat-config file that runs eslint-plugin-playwright's flat/recommended unmodified on tests/**, and a relaxed variant (test()-block-only rules like no-standalone-expect turned off) on features/** and lib/**, since Cucumber step definitions and Page Objects never call test(). The three real rule violations were fixed in source — a networkidle wait replaced with waiting for the login page's own email-input, and two innerText()+toBeTruthy() checks replaced with a web-first not.toBeEmpty() assertion — rather than silenced by config. Behaviour change: yes.

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 5/5
- **Craft** 4/5

## Security Surface

None

## Performance Surface

None

## Test Design Review

- inventory.steps.ts:27 (`await expect(item.getByTestId('item-name')).not.toBeEmpty()`) — YES, fails if the item name renders empty or never renders.
- inventory.steps.ts:47 (same assertion, second scenario) — YES, same reasoning.
- No new test files were added or modified in this diff — only two step-definition assertions and one page-object wait condition changed; both assertions were judged above.

## Verification of Developer Self-Review

- Developer's self-review claims verified independently: re-ran `eslint tests features lib` — confirmed 0 errors, 17 warnings, matching the claimed count exactly.
- Verified via `eslint --print-config` that playwright/no-skipped-test resolves to severity 1 (warn) on both tests/** and features/** — never off, matching the self-review's claim and AC4/approval gate 9.
- Verified via a constructed strict-mode config (no relaxation) that no-standalone-expect alone produces 24 errors across features/step_definitions/*.steps.ts — matches the measured baseline exactly, confirming the relaxation isn't masking a different or larger problem.
- Verified pnpm-lock.yaml diff is purely additive (397 insertions, 0 deletions) and confined to the ye-olde-magic-shop importer plus eslint/eslint-plugin-playwright/typescript-eslint and their transitive deps — matches the self-review's dependency-scope claim.

## Feedback for the Developer

### 1. Prefer full config spread over partial property extraction (non-blocking)
- **File**: `apps/ye-olde-magic-shop/eslint.config.mjs`
- **Smell**: The features/**+lib/** block spreads only `playwright.configs['flat/recommended'].rules`, while the tests/** block spreads the entire flat/recommended object (rules, languageOptions, plugins). This is correct today since flat/recommended currently has no fields besides those three, but it's an implicit assumption that could silently drift if the plugin adds new top-level config in a future release.
- **Instruction**: Non-blocking. Consider spreading the full `playwright.configs['flat/recommended']` object in the relaxed block too (merging `testBlockOnlyRules` into its `.rules` afterward), so both rule sets stay structurally symmetric and pick up any future non-rules config automatically.
