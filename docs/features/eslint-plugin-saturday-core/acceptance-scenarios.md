---
feature: "eslint-plugin-saturday-core"
bounded_context: ""
domain_terms: ["Layer", "Layer globs", "Preset", "Driver call", "Suppression"]
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: eslint-plugin-saturday-core

## Plugin exports all four flat-config presets with rules and meta

Verifies: packages/eslint-plugin-saturday exports an ESLint flat-config plugin with rules, meta (name and version read from package.json), and configs.recommended, configs['page-object'], configs.cypress, configs.webdriverio.

```gherkin
Scenario: Plugin exports all four flat-config presets with rules and meta
  Given The eslint-plugin-saturday package is installed in a project using ESLint flat config
  When The project imports the default export of @orieken/eslint-plugin-saturday
  Then The export has a rules object and a meta object whose name and version match package.json
  And configs.recommended, configs['page-object'], configs.cypress, and configs.webdriverio are all defined
```

## Package pins the eslint peer range and dev version

Verifies: The package declares peerDependencies.eslint "^9.24.0 || ^10.0.0", and is developed and tested against eslint 9.39.5 — the version magic-shop-playwright-lint uses — so the lockfile holds one eslint version across the monorepo.

```gherkin
Scenario: Package pins the eslint peer range and dev version
  When The package.json for @orieken/eslint-plugin-saturday is inspected
  Then peerDependencies.eslint equals "^9.24.0 || ^10.0.0"
  And devDependencies.eslint equals "9.39.5"
```

## Rules lint TypeScript and JavaScript without type information

Verifies: Rules parse TypeScript and JavaScript through typescript-eslint's parser; no rule needs type information, a network call, or a browser.

```gherkin
Scenario: Rules lint TypeScript and JavaScript without type information
  Given A project file is written in .ts, .js, .mjs, or .cjs
  When ESLint runs a saturday/* rule against the file using typescript-eslint's parser with no parserOptions.project configured
  Then The rule runs to completion without requesting type information, making a network call, or requiring a browser
```

## Layer settings accept test, model, and ignore globs per preset

Verifies: settings.saturday.layers accepts test, model and ignore glob lists; each preset supplies its own default test/model globs.

```gherkin
Scenario: Layer settings accept test, model, and ignore globs per preset
  Given A project configures settings.saturday.layers with test, model, and ignore glob lists, or omits them to use a preset's defaults
  When ESLint resolves layer globs for a file under each of the four presets
  Then Each preset applies its own documented default test and model globs when the user supplies none
  And Each preset applies the user's globs instead when the user supplies them
```

## A file matching no layer glob is classified as layer other

Verifies: A file matching no test/model/ignore glob is layer other, and layer-aware rules skip it.

```gherkin
Scenario: A file matching no layer glob is classified as layer other
  Given A file does not match any configured or default test, model, or ignore glob
  When A layer-aware saturday/* rule evaluates the file
  Then The file is classified as layer other and the rule reports no findings for it
```

## Every preset enables every shipped rule at its listed severity

Verifies: Every preset turns on every saturday/* rule this package ships at that rule's listed severity. site-file-names is not implemented in this slice (it ships in slice 2) so no preset references it yet.

```gherkin
Scenario: Every preset enables every shipped rule at its listed severity
  Given The plugin ships exactly the rules test-bypasses-model and assertion-in-model in this slice
  When configs.recommended, configs['page-object'], configs.cypress, and configs.webdriverio are inspected
  Then Each config turns on both saturday/* rules at their documented severity
  And No config references a rule named site-file-names
```

## Every rule documents its URL, messageId, and a fix-naming message

Verifies: Every rule defines meta.docs.url pointing at its README section, a messageId, and a message that names the fix in one sentence.

```gherkin
Scenario: Every rule documents its URL, messageId, and a fix-naming message
  Given Each saturday/* rule module is loaded
  When The rule's meta object and message templates are inspected
  Then meta.docs.url points at that rule's README section, every report uses a declared messageId, and every message names the fix in one sentence
```

## Driver call detection matches page, this.page, cy, browser, and bare $/$$ calls only

Verifies: A driver call is a call whose receiver is page, this.page, cy or browser, or a bare $ or $$ call; a call on this.locator or another element's locator is not a driver call. Both slice 1a rules share this definition.

```gherkin
Scenario: Driver call detection matches page, this.page, cy, browser, and bare $/$$ calls only
  Given A call expression's receiver is page, this.page, cy, or browser, or the call is a bare $ or $$ call
  And A second call expression's receiver is this.locator or another element's locator
  When test-bypasses-model and assertion-in-model each evaluate both call expressions using the shared driver-call definition
  Then Both rules treat the first call expression as a driver call and the second as not a driver call
```

## test-bypasses-model flags driver calls in test-layer files unless allowed

Verifies: test-bypasses-model reports each driver call inside a test-layer file, supports an allow option (array of call names) to exempt specific calls, and defaults to severity error in recommended.

```gherkin
Scenario: test-bypasses-model flags driver calls in test-layer files unless allowed
  Given A test-layer file contains a driver call
  And The rule's allow option optionally lists specific call names to exempt
  When ESLint runs test-bypasses-model, under configs.recommended by default, against the file
  Then The rule reports every driver call not named in allow
  And The rule reports nothing for a call name listed in allow
  And The recommended preset runs this rule at severity error
```

## assertion-in-model flags assertions and assertion imports inside model-layer files

Verifies: assertion-in-model reports expect(, .should(, assert.* calls, and imports of expect from @playwright/test, chai, or node:assert, inside a model-layer file. Severity error.

```gherkin
Scenario: assertion-in-model flags assertions and assertion imports inside model-layer files
  Given A model-layer file contains an expect(, .should(, or assert.* call, or imports expect from @playwright/test, chai, or node:assert
  When ESLint runs assertion-in-model against the file
  Then The rule reports each occurrence at severity error
```

## Both rules have RuleTester suites run under Vitest

Verifies: Each of the two rules has RuleTester (Vitest) unit tests, per the spec's Test Approach.

```gherkin
Scenario: Both rules have RuleTester suites run under Vitest
  Given The package's test suite includes RuleTester-based specs for test-bypasses-model and assertion-in-model
  When pnpm --filter @orieken/eslint-plugin-saturday run test executes the suite
  Then Both RuleTester suites run and pass under Vitest
```

## The benchmark script lints every benchmark suite with this plugin and the matching public plugin

Verifies: pnpm --filter @orieken/eslint-plugin-saturday run benchmark runs ESLint, plus the matching public Playwright/Cypress/WebdriverIO plugin, over each suite under packages/saturday-atlas/benchmarks/ with the suite as base path, and writes packages/eslint-plugin-saturday/benchmarks/RESULTS.md, always exiting 0.

```gherkin
Scenario: The benchmark script lints every benchmark suite with this plugin and the matching public plugin
  Given packages/saturday-atlas/benchmarks/ contains suites for Playwright, Cypress, WebdriverIO, and Saturday-structured patterns
  When pnpm --filter @orieken/eslint-plugin-saturday run benchmark runs
  Then ESLint and the matching public Playwright/Cypress/WebdriverIO plugin both run over each suite using that suite as the base path
  And The script writes packages/eslint-plugin-saturday/benchmarks/RESULTS.md and exits 0
```

## A benchmark id is caught only by a report on its mapped rule and marker line

Verifies: An id counts as caught when at least one report of its mapped rule lands in the id's file, and on the marker line when the id has one. A saturday/* report matching no id is unexpected. Public-plugin rows are listed in the results and are not gated.

```gherkin
Scenario: A benchmark id is caught only by a report on its mapped rule and marker line
  Given A benchmark suite contains marker ids, each mapped to either test-bypasses-model or assertion-in-model
  When The benchmark harness matches saturday/* reports against each id's mapped rule and marker line
  Then An id counts as caught only when its mapped rule reports in the id's file, and on its marker line when one is given
  And A saturday/* report matching no id is recorded as unexpected
  And Public-plugin rows appear in the results without being gated on catching anything
```

## RESULTS.md shows every mapped benchmark id caught with no unexpected report on the structured suite

Verifies: benchmarks/RESULTS.md shows every id mapped to test-bypasses-model (AG-1 to AG-4, CY-7, PW-7, WD-7, UN-1, UN-2) and assertion-in-model (AG-5, CY-4, PW-4, WD-4) as caught, and no unexpected saturday/* report on saturday-structured.

```gherkin
Scenario: RESULTS.md shows every mapped benchmark id caught with no unexpected report on the structured suite
  Given The benchmark harness has run against all suites
  When packages/eslint-plugin-saturday/benchmarks/RESULTS.md is inspected
  Then AG-1 through AG-4, CY-7, PW-7, WD-7, UN-1, and UN-2 are all shown caught by test-bypasses-model
  And AG-5, CY-4, PW-4, and WD-4 are all shown caught by assertion-in-model
  And The saturday-structured suite shows no unexpected saturday/* report
```

## The README documents install, all four presets, layer settings, and both rules

Verifies: The package README covers install, all four presets, the layer settings, and one section each for test-bypasses-model and assertion-in-model, in docs/writing-docs.md style, produced by the document-feature skill in the tech-writer stage. The README states the demo tape waits for slice 1b.

```gherkin
Scenario: The README documents install, all four presets, layer settings, and both rules
  Given The document-feature skill has run in the tech-writer stage
  When packages/eslint-plugin-saturday/README.md is inspected
  Then The README covers installation, all four presets, the layer settings, and one section each for test-bypasses-model and assertion-in-model, written in docs/writing-docs.md style
  And The README states that the demo tape waits for slice 1b
```

## Changed code stays under complexity 7 with at least 85% coverage on changed lines

Verifies: Every function added or changed stays under cyclomatic complexity 7; changed lines carry at least 85% test coverage.

```gherkin
Scenario: Changed code stays under complexity 7 with at least 85% coverage on changed lines
  Given Every function added or changed in this slice is analyzed
  When The analyze-complexity skill and the coverage report run against the changed lines
  Then Every added or changed function has cyclomatic complexity under 7
  And Changed lines carry at least 85% test coverage
```

## A file matching both a test and a model glob is classified as test

Verifies: settings.saturday.layers accepts test, model and ignore glob lists; each preset supplies its own default test/model globs.

```gherkin
Scenario: A file matching both a test and a model glob is classified as test
  Given A file path matches both a configured test glob and a configured model glob
  When A layer-aware saturday/* rule classifies the file's layer
  Then The file is classified as layer test, not layer model
```

## A plain JavaScript source file is layer-classified and rule-checked identically to TypeScript

Verifies: Rules parse TypeScript and JavaScript through typescript-eslint's parser; no rule needs type information, a network call, or a browser.

```gherkin
Scenario: A plain JavaScript source file is layer-classified and rule-checked identically to TypeScript
  Given A source file uses a .js, .mjs, or .cjs extension instead of .ts
  When ESLint resolves its layer and runs test-bypasses-model and assertion-in-model against it
  Then Layer-glob matching and driver-call matching behave identically to an equivalent .ts file
```
