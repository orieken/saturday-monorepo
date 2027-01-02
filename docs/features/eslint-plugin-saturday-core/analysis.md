---
feature: "eslint-plugin-saturday-core"
bounded_context: "Test Automation (Saturday Framework conventions) — specifically the new editor-lint sub-domain documented in DOMAIN_DICTIONARY.md section 9"
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call", "Suppression"]
files_touched: ["packages/eslint-plugin-saturday/package.json", "packages/eslint-plugin-saturday/tsconfig.json", "packages/eslint-plugin-saturday/src/index.ts", "packages/eslint-plugin-saturday/src/settings/layers.ts", "packages/eslint-plugin-saturday/src/configs/recommended.ts", "packages/eslint-plugin-saturday/src/configs/page-object.ts", "packages/eslint-plugin-saturday/src/configs/cypress.ts", "packages/eslint-plugin-saturday/src/configs/webdriverio.ts", "packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts", "packages/eslint-plugin-saturday/src/rules/assertion-in-model.ts", "packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts", "packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts", "packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs", "packages/eslint-plugin-saturday/benchmarks/RESULTS.md", "packages/eslint-plugin-saturday/README.md", "pnpm-lock.yaml", ".github/workflows/packages.yml", "DOMAIN_DICTIONARY.md", "docs/features/eslint-plugin-saturday-core/"]
issue_refs: ["eslint-plugin-saturday-core (factory intake, .claude/factory/claims/eslint-plugin-saturday-core.md)"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: eslint-plugin-saturday-core

## Summary

Add the new workspace package packages/eslint-plugin-saturday (@orieken/eslint-plugin-saturday), an ESLint flat-config plugin that reports Saturday test smells line-by-line in the editor. This slice (1a of 4) ships the package skeleton, the settings.saturday.layers glob system, all four presets (recommended, page-object, cypress, webdriverio), the two rules that need only one file to detect (test-bypasses-model, assertion-in-model), and a benchmark harness modeled on saturday-atlas's that runs ESLint over the shared benchmarks/ suites and writes RESULTS.md. Rule ids that Atlas also reports keep Atlas's id so both tools name one smell one way; later slices add the remaining rules and wire the plugin into apps/ye-olde-magic-shop.

### Acceptance Criteria

- packages/eslint-plugin-saturday exports an ESLint flat-config plugin with rules, meta (name and version read from package.json), and configs.recommended, configs['page-object'], configs.cypress, configs.webdriverio.
- The package declares peerDependencies.eslint "^9.24.0 || ^10.0.0", and is developed and tested against eslint 9.39.5 — the version magic-shop-playwright-lint uses — so the lockfile holds one eslint version across the monorepo.
  - Example: peerDependencies.eslint = "^9.24.0 || ^10.0.0"
  - Example: devDependencies.eslint = "9.39.5"
- Rules parse TypeScript and JavaScript through typescript-eslint's parser; no rule needs type information, a network call, or a browser.
- settings.saturday.layers accepts test, model and ignore glob lists; each preset supplies its own default test/model globs.
  - Example: recommended: test=['**/step_definitions/**','**/*.steps.*','tests/**/*.spec.*'], model=['lib/site/**']
  - Example: page-object: test=['**/*.spec.*','**/*.test.*'], model=['**/pages/**','**/*Page.*','**/flows/**']
  - Example: cypress: test=['cypress/e2e/**','**/*.cy.*'], model=['cypress/pages/**','cypress/support/commands.*']
  - Example: webdriverio: test=['test/specs/**','**/*.e2e.*'], model=['test/pageobjects/**']
- A file matching no test/model/ignore glob is layer other, and layer-aware rules skip it.
- Every preset turns on every saturday/* rule this package ships at that rule's listed severity. site-file-names is not implemented in this slice (it ships in slice 2) so no preset references it yet.
- Every rule defines meta.docs.url pointing at its README section, a messageId, and a message that names the fix in one sentence.
- A driver call is a call whose receiver is page, this.page, cy or browser, or a bare $ or $$ call; a call on this.locator or another element's locator is not a driver call. Both slice 1a rules share this definition.
- test-bypasses-model reports each driver call inside a test-layer file, supports an allow option (array of call names) to exempt specific calls, and defaults to severity error in recommended.
- assertion-in-model reports expect(, .should(, assert.* calls, and imports of expect from @playwright/test, chai, or node:assert, inside a model-layer file. Severity error.
- Each of the two rules has RuleTester (Vitest) unit tests, per the spec's Test Approach.
- pnpm --filter @orieken/eslint-plugin-saturday run benchmark runs ESLint, plus the matching public Playwright/Cypress/WebdriverIO plugin, over each suite under packages/saturday-atlas/benchmarks/ with the suite as base path, and writes packages/eslint-plugin-saturday/benchmarks/RESULTS.md, always exiting 0.
  - Example: playwright-pom -> preset page-object, no layer overrides
  - Example: cypress-modules -> preset cypress, no layer overrides
  - Example: wdio-getters -> preset webdriverio, no layer overrides
  - Example: saturday-structured -> preset recommended, no layer overrides
  - Example: agent-generated, unstructured -> preset page-object, model override ['tests/helpers/**']
- An id counts as caught when at least one report of its mapped rule lands in the id's file, and on the marker line when the id has one. A saturday/* report matching no id is unexpected. Public-plugin rows are listed in the results and are not gated.
- benchmarks/RESULTS.md shows every id mapped to test-bypasses-model (AG-1 to AG-4, CY-7, PW-7, WD-7, UN-1, UN-2) and assertion-in-model (AG-5, CY-4, PW-4, WD-4) as caught, and no unexpected saturday/* report on saturday-structured.
- The package README covers install, all four presets, the layer settings, and one section each for test-bypasses-model and assertion-in-model, in docs/writing-docs.md style, produced by the document-feature skill in the tech-writer stage. The README states the demo tape waits for slice 1b.
- Every function added or changed stays under cyclomatic complexity 7; changed lines carry at least 85% test coverage.

### Non-Functional Requirements

- **other**: Cyclomatic complexity per function MUST stay below 7 across the new package. (cyclomatic complexity per function (exclusive max) 7count)
- **other**: Lines this feature adds or modifies MUST carry at least 85% test coverage. (line coverage on changed lines 85%)
- **other**: No rule MAY require type information, a network call, or a browser — rules parse with typescript-eslint's parser only.
- **other**: The pnpm-lock.yaml diff MUST stay limited to the new importer for packages/eslint-plugin-saturday; no unrelated lockfile churn.

## Proposed Fitness Functions

- **Every saturday/* rule shipped in this slice fires correctly on valid and invalid code**
  - **Verification**: ESLint RuleTester unit tests per rule, run via Vitest in CI
  - **Owner**: qa-engineer
- **test-bypasses-model and assertion-in-model catch every slice-1a benchmark id with no unexpected saturday/* report on saturday-structured**
  - **Verification**: pnpm --filter @orieken/eslint-plugin-saturday run benchmark writes benchmarks/RESULTS.md, checked against the id-to-rule map in the spec's Who-finds-what table
  - **Owner**: qa-engineer
- **Cyclomatic complexity < 7 per function across the new package**
  - **Verification**: analyze-complexity skill / existing complexity CI gate run over packages/eslint-plugin-saturday
  - **Owner**: devops-engineer
- **At least 85% coverage on changed lines**
  - **Verification**: vitest run --coverage in CI for the new package
  - **Owner**: qa-engineer
- **No rule depends on TypeScript type information (parserServices/type-checker)**
  - **Verification**: Code review: confirm no rule file requests typed linting services
  - **Owner**: code-reviewer
- **pnpm-lock.yaml diff stays scoped to the new importer**
  - **Verification**: Manual diff inspection during code review / PR review
  - **Owner**: code-reviewer

## Out of Scope

- raw-locator-in-page and god-page rules, and the slice 1b demo VHS tape — slice 1b, depends on this slice.
- brittle-selector, swallowed-failure, hardcoded-credentials, app-action, test-order-dependency, site-file-names, structural-locator-in-model — slice 2.
- Wiring the plugin into apps/ye-olde-magic-shop, bulk suppressions, and GOLDEN.md — slice 3.
- The NFR 'linting the magic shop adds less than 2s to pnpm lint on CI' — not measurable until slice 3 wires the plugin into a consumer app.
- Autofixes (suggestions with hasSuggestions are allowed only where the fix is certain, per the spec's Out of Scope, but neither slice-1a rule proposes one).
- Rules that need the whole suite (wrong-direction, cycle, sideways, unused-page, candidate-page) — Atlas's territory, not this plugin's.
- Publishing @orieken/eslint-plugin-saturday to npm.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Test Automation (Saturday Framework conventions) — specifically the new editor-lint sub-domain documented in DOMAIN_DICTIONARY.md section 9
- **Context Crossings**: Rule-id namespace shared with @orieken/saturday-atlas (test-bypasses-model, assertion-in-model keep Atlas's ids per the spec's Decision) — convention-level coupling only, neither package depends on the other., Benchmark suites under packages/saturday-atlas/benchmarks/ are read (not modified) by this package's own harness., apps/ye-olde-magic-shop's lint pipeline — not touched until slice 3.

### Domain Events (Event Storming Lite)

- **Commands**: None
- **Events Produced**: None
- **Owning Aggregates**: None
- **Read Models / Projections**: None

### Affected Components

- `packages/eslint-plugin-saturday/package.json` — New workspace package manifest: name @orieken/eslint-plugin-saturday, ESM exports, tsup build, vitest test, benchmark script, eslint peerDependency.
- `packages/eslint-plugin-saturday/tsconfig.json` — New package's TypeScript config, following packages/saturday-playwright/tsconfig.json's shape.
- `packages/eslint-plugin-saturday/src/index.ts` — Plugin entry point: exports rules, meta, and configs (recommended, page-object, cypress, webdriverio).
- `packages/eslint-plugin-saturday/src/settings/layers.ts` — Resolves settings.saturday.layers glob lists to a file's layer (test/model/ignore/other), with per-preset defaults.
- `packages/eslint-plugin-saturday/src/configs/recommended.ts` — recommended preset: Saturday layout globs, every implemented saturday/* rule on, including site-file-names placeholder deferred to slice 2.
- `packages/eslint-plugin-saturday/src/configs/page-object.ts` — page-object preset globs and rule set.
- `packages/eslint-plugin-saturday/src/configs/cypress.ts` — cypress preset globs and rule set.
- `packages/eslint-plugin-saturday/src/configs/webdriverio.ts` — webdriverio preset globs and rule set.
- `packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts` — Slice 1a rule: reports driver calls inside test-layer files.
- `packages/eslint-plugin-saturday/src/rules/assertion-in-model.ts` — Slice 1a rule: reports assertion calls/imports inside model-layer files.
- `packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts` — RuleTester (Vitest) suite for test-bypasses-model.
- `packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts` — RuleTester (Vitest) suite for assertion-in-model.
- `packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs` — Benchmark harness modeled on packages/saturday-atlas/scripts/run-benchmarks.mjs: scans each suite, runs the matching public plugin, writes RESULTS.md, exits 0.
- `packages/eslint-plugin-saturday/benchmarks/RESULTS.md` — Generated output of the benchmark harness — not hand-written, but the AC's pass/fail evidence.
- `packages/eslint-plugin-saturday/README.md` — Install, presets, layer settings, and one section per slice-1a rule, per docs/writing-docs.md style via the document-feature skill.
- `pnpm-lock.yaml` — New importer for packages/eslint-plugin-saturday and its eslint/typescript-eslint/public-plugin dependencies; diff must stay scoped to this package only.
- `.github/workflows/packages.yml` — Add `pnpm --filter @orieken/eslint-plugin-saturday run build` and `run test` to the existing Build Packages / Test Packages steps; do not add it to the publish job (out of scope).
- `DOMAIN_DICTIONARY.md` — Updated (this session): added section 9 defining this package's Layer, Layer globs, Preset, Driver call and Suppression terms, explicitly disambiguated from Saturday Atlas's same-named Layer/Preset terms in section 8.
- `docs/features/eslint-plugin-saturday-core/` — Permanent artifact destination once the pipeline completes (per CLAUDE.md's Where artifacts live).

### Data Model Changes

None

### API Changes

None

### New Dependencies

- eslint (peerDependency, ^9.24.0 || ^10.0.0; devDependency pinned to 9.39.5 for local dev/test)
- typescript-eslint (parser + rule-creation utilities; no typed-linting services used)
- typescript (devDependency, matching monorepo's ^5.6.3 pattern)
- tsup (devDependency, build, matching packages/saturday-playwright's pattern)
- rimraf (devDependency, clean script)
- vitest + @vitest/coverage-v8 (devDependency, RuleTester test runner and coverage)
- @types/node (devDependency)
- eslint-plugin-playwright (devDependency, benchmark harness runs it over playwright-pom/saturday-structured/agent-generated/unstructured)
- eslint-plugin-cypress (devDependency, benchmark harness runs it over cypress-modules)
- an ESLint plugin for WebdriverIO (devDependency, benchmark harness runs it over wdio-getters — exact package name unconfirmed, see Open Questions)

## Task List

None

### Developer Tasks

1. Scaffold packages/eslint-plugin-saturday (package.json, tsconfig.json, src/index.ts), following packages/saturday-playwright's package.json/tsconfig.json shape, with peerDependencies.eslint "^9.24.0 || ^10.0.0" and devDependencies.eslint pinned to 9.39.5.
2. Implement settings.saturday.layers resolution (test/model/ignore globs -> layer, defaulting to other) and the four presets' default glob tables from the spec.
3. Implement test-bypasses-model: report each driver call in a test-layer file; support the allow option; default severity error in recommended.
4. Implement assertion-in-model: report expect(/.should(/assert.* calls and expect imports from @playwright/test, chai, node:assert in a model-layer file; severity error.
5. Wire configs.recommended/page-object/cypress/webdriverio to turn on every implemented saturday/* rule at its listed severity; structure the rule list so adding site-file-names in slice 2 needs no rework.
6. Add meta.docs.url, messageId and a one-sentence fix message to each rule.
7. Build the benchmark harness (scripts/run-benchmarks.mjs) modeled on packages/saturday-atlas/scripts/run-benchmarks.mjs: run ESLint plus the matching public plugin over each of the six benchmarks/ suites per the spec's preset/layer-override table; write benchmarks/RESULTS.md; always exit 0.
8. Add the benchmark script to package.json (pnpm --filter @orieken/eslint-plugin-saturday run benchmark) and the public-plugin devDependencies it needs.
9. Run pnpm install to add the new importer to pnpm-lock.yaml; verify the diff stays scoped to this package.

### QA Tasks

1. Write RuleTester (Vitest) suites for test-bypasses-model and assertion-in-model; include at least one invalid case per rule drawn from a benchmark suite (e.g. PW-7 for test-bypasses-model, PW-4 for assertion-in-model).
2. Run the benchmark harness and confirm RESULTS.md shows every test-bypasses-model id (AG-1..4, CY-7, PW-7, WD-7, UN-1, UN-2) and every assertion-in-model id (AG-5, CY-4, PW-4, WD-4) caught, with no unexpected saturday/* report on saturday-structured.
3. Verify coverage on changed lines is at least 85% via vitest run --coverage.
4. Verify cyclomatic complexity stays below 7 per function (analyze-complexity skill).

### Tech Writer Tasks

1. Write packages/eslint-plugin-saturday/README.md: install, the four presets, the layer settings (including the 'test glob wins over model glob' precedence edge case), and one section each for test-bypasses-model and assertion-in-model (what it reports, why, how to fix, options), in docs/writing-docs.md style, via the document-feature skill.
2. State in the README that the demo VHS tape lands in slice 1b, not this slice.

### DevOps Tasks

1. Add pnpm --filter @orieken/eslint-plugin-saturday run build and run test to the existing Build Packages / Test Packages steps in .github/workflows/packages.yml.
2. Do not add the new package to the publish job's filter list — publishing to npm is out of scope for this feature.

## Edge Cases and Risks

- A file matches both a test glob and a model glob.: test wins; the package README states this precedence explicitly, per the spec's Edge Cases.
- A .js, .mjs, or .cjs source file.: Checked the same as .ts — typescript-eslint's parser handles plain JS, and layer-glob/driver-call matching apply identically regardless of extension.

## Definition of Done

- Every slice 1a Package and Rules acceptance criterion in the pinned spec (features/eslint-plugin-saturday.md, sha256 89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c) is met.
- packages/eslint-plugin-saturday builds, lints, and tests clean (pnpm --filter @orieken/eslint-plugin-saturday run build | test).
- pnpm --filter @orieken/eslint-plugin-saturday run benchmark writes benchmarks/RESULTS.md showing every slice-1a-mapped id caught by test-bypasses-model or assertion-in-model, with no unexpected saturday/* report on saturday-structured.
- The package README documents install, all four presets, layer settings, and both slice-1a rules, in docs/writing-docs.md style, produced via the document-feature skill; it states the demo tape waits for slice 1b.
- Every function added or changed stays under cyclomatic complexity 7; changed lines carry at least 85% test coverage.
- pnpm-lock.yaml's diff is limited to the new importer for packages/eslint-plugin-saturday.
- .github/workflows/packages.yml builds and tests the new package without publishing it.
- DOMAIN_DICTIONARY.md carries this package's Layer/Layer globs/Preset/Driver call/Suppression terms, disambiguated from Atlas's section 8 terms of the same name (done in this analysis).
