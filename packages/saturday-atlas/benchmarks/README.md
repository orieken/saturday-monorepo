# Atlas benchmark suites

Three small suites written in the page-object styles teams use most, each with the same smells
planted on purpose. They check whether Atlas finds those smells in a suite that does not use
Saturday's Site-Centric pattern, and they show the gaps as misses.

The suites are never run. Atlas reads source only, so the code only has to look real.

| Suite | Style | Flow layer |
| --- | --- | --- |
| `playwright-pom/` | Playwright Test, class page objects with constructor locators | `*Actions` class |
| `cypress-modules/` | Cypress, exported page-module objects with selector strings | custom commands (`Cypress.Commands.add`) |
| `wdio-getters/` | WebdriverIO boilerplate, classes with `$()` getters exported as default singletons | `*Flow` class |

Each suite plants the same ten smells, numbered the same way (`PW-1`, `CY-1`, `WD-1` are the same
smell): a page that calls a flow (and the loop it makes), an inline locator in a page, a fixed wait
in a page and in a test, an assertion in a page, a page that drives the next page, a page with 24
public members that nothing uses, and a test that drives the browser itself. Each smell has a
`// SMELL` comment where it is planted. The Cypress suite adds one proposed rule, `app-action`.

`<suite>/expected.json` lists every planted smell: the Atlas rule that should report it, where, and
the refactoring to suggest, in that framework's own words. Those suggestions are the target for
the per-preset vocabulary in the plan; Atlas does not print them yet.

## Run

```bash
pnpm --filter @orieken/saturday-atlas run benchmark
```

The script scans each suite, matches findings to planted smells, and rewrites `RESULTS.md`. It
always exits 0: a miss is a gap to plan for, not a broken build. An expectation matches a finding
with the same rule and either the same node names (`nodes`) or the same file, plus the line of
`marker` when one is given.

## Why Atlas misses what it misses (2027-01-01)

`playwright-pom` is the baseline: the `page-object` preset reads it fully, 11 of 11.

`cypress-modules` gets an empty map, 0 of 11:

- Page modules are objects and commands are `Cypress.Commands.add` calls; Atlas only makes nodes
  from `class` declarations.
- `*.cy.ts` is not a test path, so the specs are not test nodes.
- `cy.get(`, `cy.contains(` and `cy.wait(<ms>)` are not in the raw-call or hard-wait vocabulary.
- With no classes, detection falls back to the `saturday` preset.
- Cypress asserts with `.should()`, not an imported `expect`, so `assertion-in-model` cannot see it.

`wdio-getters` finds the classes but no edges, 3 of 10, plus 5 false `unused-page` findings:

- Each page object is `export default new LoginPage()`. A reference resolves to that instance, not
  to the class, so no dependency is recorded and every page looks unused. `WD-6b` counts as caught
  only because of this.
- `*.e2e.ts` is not a test path.
- `$(` inside a method and `browser.pause(` are not in the vocabulary. The `$()` getters are
  correctly left alone, which a driver profile must keep.
- The shared `Page` base class is placed in the page layer because its name matches `*Page`.
