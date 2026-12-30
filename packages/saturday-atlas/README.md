# @orieken/saturday-atlas

> Prototype. See `features/saturday-atlas.md` for the plan and the open decisions.

![Saturday Atlas walking through a tangled suite: a page that runs a flow, an element that reaches into a page, a page that imports a step file](docs/atlas-demo.gif)

[Watch the 30-second demo (MP4)](docs/atlas-demo.mp4). Regenerate both with `pnpm demo:media`.

Saturday Atlas reads a Saturday suite's TypeScript source and draws its site model as a map: tests,
sites, flows, pages, partials and elements in columns, left to right. It does not run the tests.

- A dependency that points **down** the layers (Test → Site → Flow → Page → Partial → Element) is
  green and flows in its direction.
- A dependency that points **back up** (a page that runs a flow, an element that knows its page, model
  code that imports a step file) is red and flashes.
- A page that depends on another page is amber: the hand-off belongs in a flow.

The side panel lists every smell with its file, line and the offending line of code.

## Use

```bash
pnpm --filter @orieken/saturday-atlas atlas scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json
```

| Flag | Effect |
|---|---|
| `--out <file>` | The HTML map. One file, no network. Default `atlas.html`. |
| `--json <file>` | The same graph and findings as JSON, for CI or another tool. |
| `--fail-on error\|warning` | Exit 1 when a finding has that severity or worse. |

`fixtures/tangled-suite/` is a small suite with one of each smell. Scan it to see every colour.

## Layers

A class's layer comes from what it extends: `BaseSite`, `BaseFlow`, `BasePage`, `BasePartial`,
`BaseElement`, `BaseFilter`, directly or through your own base classes. A test is any `*.spec.ts`,
`*.test.ts`, `*.steps.ts`, or file under `step_definitions/` or `features/support/`.

The scanner follows `registerPage('cartPage', CartPage)` and `getPage('cartPage')` names, and site
accessors such as `site.cartPage`, so a flow or test that reaches a page through the site still
links to that page.

## Smells

| Rule | Severity | What it means |
|---|---|---|
| `wrong-direction` | error | A lower layer depends on a higher one. |
| `cycle` | error | Model classes that depend on each other in a loop. |
| `test-bypasses-model` | error | A test uses `page`, `locator(`, `getBy*(` itself. |
| `sideways` | warning | A page depends on another page. |
| `raw-locator-in-page` | warning | A page builds locators inline instead of registering elements. |
| `assertion-in-model` | warning | Model code imports `expect` or `assert`. |
| `hard-wait` | warning | `waitForTimeout(` or `setTimeout(`. |
| `god-page` | warning | A page over 20 public members or 200 lines. |
| `unused-page` | info | A registered page that no test or flow reaches. |
