---
type: feature
status: ready
created: 2027-01-01
requested-by: oscar
depends-on: [saturday-atlas, saturday-atlas-presets]
---

# Find the same smells in Cypress, WebdriverIO and unstructured suites (Saturday Atlas)

## Request

> we should plan out how to use this diagraming tool on a framework that doesnt use our patterns
> [...] we can still map it out the same way and offer the same suggestions

> ok lets fix these

"These" are the gaps that the benchmark suites in `packages/saturday-atlas/benchmarks/` show.

## Summary

Atlas reads a Playwright suite built from classes well. It reads other suites badly: it makes nodes
only from `class` declarations, recognises only Playwright browser calls, reads only `.ts` files,
and misses common test file names. This feature closes those gaps. The map, the colours, the ranks
and the verdict rules do not change. The JSON contract gains only additive fields: `meta.driver`,
`node.shape` and `node.candidate`. No existing field changes.

## Baseline (2027-01-01, `pnpm --filter @orieken/saturday-atlas run benchmark`)

| Suite | Planted smells caught | False positives |
| --- | --- | --- |
| `playwright-pom` | 11 of 11 | 0 |
| `wdio-getters` | 3 of 10 | 5 `unused-page` |
| `cypress-modules` | 0 of 11 | 0 |
| `unstructured` | 2 of 10 | 0 |
| `agent-generated` | 0 of 8 | 0 |
| `saturday-structured` | no planted smells | 1 red edge on `world.ts` |

## Domain Language

| Term | Meaning |
|---|---|
| Driver profile | The browser-call vocabulary of one driver: raw calls, element definitions, fixed waits and assertions. |
| Driver | `playwright`, `cypress` or `webdriverio`. |
| Node shape | What a node is in source: `class`, `object` (an exported object literal), `function` (an exported function) or `command` (a `Cypress.Commands.add` call). |
| Instance export | `export default new LoginPage()` or `export const loginPage = new LoginPage()`. |
| Base class | A class that two or more mapped classes in one layer extend. |
| Candidate page | A selector that three or more tests use directly, when the suite has no page layer. |
| Test | One `test(...)` or `it(...)` call, or one step definition. |
| Same selector | The same string literal given to a raw call, or for Playwright the same arguments to one `getBy*` method. |
| Benchmark suite | A directory under `packages/saturday-atlas/benchmarks/` with an `expected.json`. |

Layers keep the ranks of the Atlas spec: test 6, site 5, flow 4, page 3, partial 2, element and
filter 1.

## Acceptance Criteria

### Files and test paths

- [ ] Given a `.js`, `.mjs` or `.cjs` file, then Atlas maps it as it maps a `.ts` file. Skip `.d.ts`.
- [ ] Skip the directories `node_modules`, `dist`, `build`, `coverage`, `cypress/downloads`,
      `cypress/videos` and `cypress/screenshots`, as well as those skipped today.
- [ ] Treat a file as a test when its name ends in `.spec`, `.test`, `.steps`, `.cy` or `.e2e`
      before the extension, or when it is under `step_definitions/`, `features/support/` or
      `cypress/e2e/`.

### Correctness fixes

- [ ] Given an instance export, when a file refers to the instance, then the edge targets the
      instance's class.
- [ ] Given a base class, then it gets no node and no finding. The node detail panel of each subclass
      names it. A class that one subclass extends is still a node.
- [ ] Given a class declared in a test file, then it is part of that file's test node, not a node of
      its own.
- [ ] Given a dependency between two test nodes, then Atlas draws no edge and reports no finding.

### Driver profiles

- [ ] Detect the driver from the scanned directory's `package.json` dependencies, else from imports:
      `@playwright/test` or `playwright`, `cypress`, `@wdio/globals` or `webdriverio`. Default
      `playwright`.
- [ ] Accept `driver` in `atlas.config.json` and `--driver <name>`. The flag overrides the file.
      Given an unknown driver, exit 2 and name the field.
- [ ] Print the driver and the reason on the preset line, and show the driver in the page header.
- [ ] Judge `test-bypasses-model`, `raw-locator-in-page`, `hard-wait` and `assertion-in-model`
      with the active profile:

| Driver | Raw call | Element definition, never a finding | Fixed wait | Assertion in model code |
| --- | --- | --- | --- | --- |
| `playwright` | as today | as today, plus a locator assigned in a constructor | as today | as today |
| `cypress` | `cy.get(`, `cy.contains(`, `cy.find(` or `cy.xpath(` whose first argument is a string or template literal | a string property or constant; `cy.get(cartPage.checkoutButton)` is an element use, not a raw call | `cy.wait(` with a number literal | `.should(`, `.and(`, or an imported `expect` |
| `webdriverio` | `$(`, `$$(`, `browser.$(`, `browser.$$(` | a getter whose body returns `$(...)` or `$$(...)` | `browser.pause(` | an imported `expect` |

- [ ] The `playwright` profile MUST give exactly today's findings on `fixtures/tangled-suite`,
      `fixtures/page-object-suite`, `fixtures/playwright-fixtures-suite` and
      `apps/ye-olde-magic-shop`, except the two World-class red edges the correctness fixes remove.

### Nodes beyond classes

- [ ] Make a node of an exported object literal, an exported function, and each
      `Cypress.Commands.add('<name>', ...)` call, with the shapes `object`, `function` and `command`.
- [ ] Add the matcher `shape` to layer rules. Apply `name` and `path` to every shape.
- [ ] Given a call `cy.<name>(...)` in any file, when a command `<name>` is declared, then the edge
      targets that command.
- [ ] Count public members of an object node as its properties, for `god-page`.
- [ ] Add two presets:

| Preset | Flow | Page | Partial |
| --- | --- | --- | --- |
| `cypress` | each command; functions under `**/support/**` | objects and classes named `*Page`, `*page`, or under `**/pages/**` | objects and classes named `*Component`, `*Section` |
| `functional` | functions under `**/helpers/**`, `**/actions/**`, `**/flows/**`, `**/tasks/**` | objects named `*Page`, `*page`; functions named `create*Page` | objects named `*Component` |

- [ ] Detection order: `saturday`; `playwright-fixtures`; `cypress` when the driver is `cypress`;
      `page-object` when a class name ends in `Page`; `functional` when an exported function or
      object matches its rules; else `saturday`.

### Candidate pages

- [ ] Given a suite where the layer map places no page, when three or more tests use the same
      selector in a raw call, then report one info finding `candidate-page` per selector. Its file
      is the first such test file in path order; its message lists the other files and the count.
- [ ] Given the same suite, report one info finding `no-model` with the count of raw calls in tests,
      so the map is never silently empty.
- [ ] Given the same suite, report `test-bypasses-model` in each test file that uses a
      candidate-page selector.
- [ ] Show candidate pages as dashed nodes in the Page column. They get no edges.

### Benchmarks

- [ ] Each slice that changes a benchmark result updates `benchmarks/RESULTS.md` in the same PR, by
      running the benchmark script.
- [ ] After all slices: `wdio-getters` catches at least 9 of 10 and reports no false `unused-page`;
      `cypress-modules` catches at least 9 of the 10 smells that use existing rules;
      `agent-generated` catches AG-1 to AG-5 and AG-7; `unstructured` catches UN-1 to UN-4;
      `saturday-structured` reports no finding; `playwright-pom` stays at 11 of 11.

## Slices

| Order | Covers | Benchmark rows it moves | Depends on |
| --- | --- | --- | --- |
| `atlas-suite-files` | Files and test paths; correctness fixes | WD-1, WD-1b, WD-5, the 5 false `unused-page`, SS-FP-1 | none |
| `atlas-driver-profiles` | Driver profiles | WD-2, WD-3, WD-7, WD-8, UN-3 stays | `atlas-suite-files` |
| `atlas-non-class-nodes` | Nodes beyond classes, `cypress` and `functional` presets | CY-1 to CY-8, AG-1 to AG-5 | `atlas-driver-profiles` |
| `atlas-candidate-pages` | Candidate pages | UN-1, UN-2, UN-4, AG-7 | `atlas-non-class-nodes` |

## Edge Cases

- A suite mixes drivers (a Cypress suite with a few Playwright component tests): detection picks the
  driver with the most importing files and prints both counts. A tie goes to `playwright`, then
  `cypress`, then `webdriverio`. `driver` in the config decides.
- An object literal that is not exported gets no node.
- A command name that two `Commands.add` calls declare: the first declaration wins and Atlas warns once.
- A `.js` file with a syntax error: report it on stderr and scan the rest, as for `.ts`.

## Non-Functional Requirements

- The `apps/ye-olde-magic-shop` scan MUST stay under 5 s in CI.
- Each benchmark suite scan MUST finish under 5 s.
- Code MUST keep cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.

## Out of Scope

- Screenplay, Nightwatch, TestCafe and selenium-webdriver profiles and presets.
- Suites in languages other than TypeScript and JavaScript.
- The proposed rules that lint plugins already cover: `no-assertion`, `conditional-in-test`,
  `swallowed-failure`, `test-order-dependency`, `brittle-selector`, `hardcoded-credentials`. See
  Decisions.
- `app-action`. It waits until a real Cypress suite shows it is common.
- Per-preset wording of finding messages and of the AI review's rules pack (a later slice).

## Hypothesis and Target Metric

We believe Atlas can give a team that does not use Saturday the same structural findings it gives a
Saturday team. We will know when the benchmark targets under Acceptance Criteria hold with no config
file in any benchmark suite.

## Trust Boundaries

Unchanged from the Atlas and presets specs: the scanned directory, its `package.json` and its
`atlas.config.json` are untrusted data. No code from the scanned suite runs, no network call.

## Test Approach

- Unit: each driver profile's patterns, driver detection, each node shape, instance-export
  resolution, base-class detection, test-to-test edges, candidate-page grouping.
- Regression: the `playwright` profile criterion above.
- Benchmarks: the script's numbers are the acceptance evidence for the benchmark criteria.

## Infrastructure and Deploy Notes

No env vars, no migrations, no new dependency expected. The benchmark script stays report-only and
out of CI.

## Open Questions

- The target date for the hypothesis. As in the parent Atlas spec, Oscar sets it.

## Decisions

- Per-test smells that ESLint plugins already find (`eslint-plugin-playwright`,
  `eslint-plugin-cypress`, `eslint-plugin-wdio`) stay with those plugins. Atlas keeps to structure:
  layers, direction, model code and candidate pages. (Recommended default, 2027-01-01; confirm or
  change before the orders run.)
