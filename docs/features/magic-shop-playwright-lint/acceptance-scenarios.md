---
feature: "magic-shop-playwright-lint"
bounded_context: ""
domain_terms: ["Test Automation"]
files_touched: []
issue_refs: ["intake/magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: magic-shop-playwright-lint

## Lint applies the strict Playwright rule set to spec files

Verifies: Running `pnpm --filter @orieken/ye-olde-magic-shop run lint` MUST run eslint-plugin-playwright's flat/recommended config on tests/**, and the same config with no-standalone-expect, expect-expect, and the test()-block-only rules turned off on features/** and lib/**.

```gherkin
Scenario: Lint applies the strict Playwright rule set to spec files
  Given The magic shop package has an ESLint flat config in place
  When A developer runs the lint command for the magic shop package
  Then Files under tests/** are linted against eslint-plugin-playwright's flat/recommended rule set, unmodified
```

## Lint relaxes test()-block-only rules for step definitions and page objects

Verifies: Running `pnpm --filter @orieken/ye-olde-magic-shop run lint` MUST run eslint-plugin-playwright's flat/recommended config on tests/**, and the same config with no-standalone-expect, expect-expect, and the test()-block-only rules turned off on features/** and lib/**.

```gherkin
Scenario: Lint relaxes test()-block-only rules for step definitions and page objects
  Given The magic shop package has an ESLint flat config in place
  When A developer runs the lint command for the magic shop package
  Then Files under features/** and lib/** are linted against the same recommended rule set, with no-standalone-expect, expect-expect, and other rules that assume a test() block turned off
```

## Lint run reports zero errors on the finished change

Verifies: The lint run MUST report 0 errors on the finished change.

```gherkin
Scenario: Lint run reports zero errors on the finished change
  Given All identified rule violations have been fixed in source
  When A developer runs the lint command for the magic shop package
  Then The command reports 0 ESLint errors
```

## Every repair to a test or page file preserves its regression signal

Verifies: Every fix to a test or page file MUST follow the Test Repair Contract: no assertion removed or weakened, and each fix states what the test could catch before the fix and what it can catch after.

```gherkin
Scenario: Every repair to a test or page file preserves its regression signal
  Given A lint violation required changing an existing test or page file
  When The fix for that violation is checked against the Test Repair Contract
  Then No assertion was removed or weakened by the fix
  And The fix states what the test could catch before the change and what it can catch after, backed by source-code evidence
```

## Warnings stay visible without failing the lint run

Verifies: Warning-level rule violations MUST stay visible in the lint output and MUST NOT fail the lint run or the CI step.

```gherkin
Scenario: Warnings stay visible without failing the lint run
  Given The lint configuration leaves no-skipped-test and other warning-level rules enabled
  When A developer runs the lint command for the magic shop package and warning-level violations exist
  Then The warnings, including any no-skipped-test warning, appear in the lint output
  And The lint command still exits successfully
```

## CI lint step tolerates warnings

Verifies: The build-and-test job in .github/workflows/packages.yml MUST add a 'Lint ye-olde-magic-shop' step that fails the job only on ESLint errors, not on warnings.

```gherkin
Scenario: CI lint step tolerates warnings
  Given The build-and-test job includes a 'Lint ye-olde-magic-shop' step
  When That step runs and the lint output contains only warning-level violations
  Then The build-and-test job continues and does not fail because of those warnings
```

## CI lint step fails the build on errors

Verifies: The build-and-test job in .github/workflows/packages.yml MUST add a 'Lint ye-olde-magic-shop' step that fails the job only on ESLint errors, not on warnings.

```gherkin
Scenario: CI lint step fails the build on errors
  Given The build-and-test job includes a 'Lint ye-olde-magic-shop' step
  When That step runs and the lint output contains at least one error
  Then The build-and-test job fails
```

## Existing BDD and E2E suites are unaffected by the lint change

Verifies: Every scenario and test that passed before this change MUST still pass after it.

```gherkin
Scenario: Existing BDD and E2E suites are unaffected by the lint change
  Given The magic shop package's BDD and E2E suites passed before the lint change
  When The same suites are run after the lint change
  Then `pnpm --filter @orieken/ye-olde-magic-shop run test:bdd` passes with the same scenario count as before
  And `pnpm --filter @orieken/ye-olde-magic-shop run test:e2e` passes with the same spec count as before
```

## Lockfile diff stays scoped to the magic shop package and its new dependencies

Verifies: The pnpm-lock.yaml diff MUST stay limited to the ye-olde-magic-shop importer entry and the new eslint / eslint-plugin-playwright packages.

```gherkin
Scenario: Lockfile diff stays scoped to the magic shop package and its new dependencies
  Given pnpm install resolves the new eslint and eslint-plugin-playwright dependencies
  When The resulting pnpm-lock.yaml is compared against its prior state
  Then The diff touches only the ye-olde-magic-shop importer entry and the new eslint / eslint-plugin-playwright package entries
```
