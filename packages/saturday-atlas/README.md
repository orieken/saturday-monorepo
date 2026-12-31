# @orieken/saturday-atlas

![Saturday Atlas walking through a tangled suite: a page that runs a flow, an element that reaches into a page, a page that imports a step file](docs/atlas-demo.gif)

[Watch the 30-second demo (MP4)](docs/atlas-demo.mp4). Regenerate both with `pnpm demo:media`.

Saturday Atlas reads a Saturday suite's TypeScript source and draws its site model as a map: tests,
sites, flows, pages, partials and elements in columns, left to right. It does not run the tests.

The scanner resolves every class reference through a `ts.Program` type checker, not by matching
identifier text. Two classes with the same name in different files, an aliased import, and a class
re-exported through a barrel `index.ts` each resolve to the class their own file actually imports.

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

## Exit codes

| Code | When |
|---|---|
| `0` | The scan completed, and no finding matched `--fail-on` (or `--fail-on` was not given). |
| `1` | A finding's severity matched or exceeded `--fail-on`. |
| `2` | The scanned directory does not exist, or `--fail-on` is not `error` or `warning`. Writes no file. |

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

## Testing the generated page

Two test commands cover different things:

- `pnpm --filter @orieken/saturday-atlas run test` runs the Vitest suite against the scanner and
  renderer source.
- `pnpm --filter @orieken/saturday-atlas run test:page` runs a Playwright suite
  (`tests/page.spec.ts`) against the real HTML page. It scans `fixtures/tangled-suite`, renders
  the atlas, opens the file from disk, and checks the page the way a user sees it: node and edge
  rendering per layer, edge colour and animation for each verdict, reduced-motion handling,
  click-to-dim, finding selection, the "Problems only" filter, and that a selector or file name
  holding literal `<script>` text renders as visible text and runs no script. It also asserts the
  page makes zero network requests when opened from a `file://` URL.

Install the bundled browser once before running `test:page`:

```bash
pnpm exec playwright install chromium
```

`playwright.config.ts` only picks up `tests/**/*.spec.ts`, so `test` and `test:page` never run
each other's files.

## Continuous integration

`build-and-test` in `.github/workflows/packages.yml` runs `test` and `test:page` on every push to
main and on every pull request.

The CI step installs the bundled browser with `--with-deps`:

```bash
pnpm exec playwright install --with-deps chromium
```

A GitHub-hosted runner starts with no browser. The `--with-deps` flag adds the OS-level libraries
the browser needs. A developer's own machine usually has these already, so the local prerequisite
above omits the flag.

After the tests pass, CI scans `apps/ye-olde-magic-shop` and uploads the result as a build
artifact named `saturday-atlas-ye-olde-magic-shop` (`atlas.html` and `atlas.json`). The scan step
carries no `--fail-on` flag: a finding appears in the artifact for review, but it does not fail
the build. `@orieken/saturday-atlas` is not yet published to npm, so it does not appear in the
workflow's publish job.
