# Atlas benchmark suites

Six small suites. Three are written in the page-object styles teams use most, each with the same
smells planted on purpose. Three more form two before-and-after pairs that show how we would
refactor a suite into Saturday's Site-Centric structure. Together they check whether Atlas finds
the smells, and they show its gaps as misses.

The suites are never run. Atlas reads source only, so the code only has to look real.

| Suite | Style | Flow layer |
| --- | --- | --- |
| `playwright-pom/` | Playwright Test, class page objects with constructor locators | `*Actions` class |
| `cypress-modules/` | Cypress, exported page-module objects with selector strings | custom commands (`Cypress.Commands.add`) |
| `wdio-getters/` | WebdriverIO boilerplate, classes with `$()` getters exported as default singletons | `*Flow` class |

### Before and after

All three suites below test the same shop (`/login`, `/products`, `/cart`, `/checkout`) with the
same ten scenarios: three for sign-in, two for search, three for the cart, two for checkout.

| Suite | Role | How it was written |
| --- | --- | --- |
| `unstructured/` | Before, pair 1 | By hand, as the big red flag: raw selectors, copied login steps, fixed waits, a try/catch that hides a failure, a test with no assertion, serial tests that share state. Each smell has a `// SMELL UN-n` comment. |
| `agent-generated/` | Before, pair 2 | By a Claude agent from a plain developer prompt, told not to read this repository or use its rules. Kept exactly as written; no `// SMELL` comments were added. |
| `saturday-structured/` | After, for both | By hand: a `Shop` site, five pages, three flows (one composes another), two custom elements, and Cucumber features with step definitions. Credentials come from the environment. |

The agent's suite is tidier than the unstructured one: it has helper functions, role selectors and
polling assertions. It still has no page model, asserts inside a helper, and has one test that
passes on either branch of an `if`, so it cannot fail.

### Smells in the page-object suites

Each page-object suite plants the same ten smells, numbered the same way (`PW-1`, `CY-1`, `WD-1` are the same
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

`unstructured` and `agent-generated` show almost nothing, 2 of 10 and 0 of 8. With no site, flow
or page class, `test-bypasses-model` stays off by design, so the worst suite looks nearly clean:
only its fixed waits show. The agent's helpers are functions, so `assertion-in-model` cannot see
the `expect` in `helpers/actions.ts`. The proposed `candidate-page` finding is for these suites.

`saturday-structured` has no smells and reproduces one Atlas false positive: the World class in
`features/support/` is placed in the test layer, so `world.ts`, which uses its own class, gets a
red test-to-test edge whose message says "a higher layer". `apps/ye-olde-magic-shop` shows the same
two red edges today (`world.ts` and `hooks.ts`). Step files here import a `ShopWorld` interface, as
the magic shop does, which avoids the same edge from every step file.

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
