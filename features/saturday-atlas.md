---
type: feature
status: ready
created: 2026-12-30
requested-by: oscar
---

# Map a Saturday suite's site model (Saturday Atlas)

> A working prototype is in `packages/saturday-atlas/` (PR #37). This spec covers the work that turns
> it into the delivered package: a type-checker resolver, a Playwright test of the page, and CI.

## Request

> Make a new plugin for Saturday that people can use to visualize their page object framework and
> tests, to see if there are any antipatterns or code smells. A small site and an interactive map of
> all the pages, their objects and dependencies. Any deps going in the wrong direction are red and
> flashing; good dependency flow is green.

## Summary

A team points `saturday-atlas` at their Saturday suite. It reads the TypeScript source (it does not
run the tests), builds a graph of the site model, checks the graph against the Site-Centric rules,
and writes one self-contained HTML file. The file shows the layers left to right, colours every
dependency by direction, and lists each smell with its file and line.

## Domain Language

- **Site model**: the classes a suite builds on `@orieken/saturday-core`: sites, flows, pages,
  partials, elements and filters.
- **Layer**: one row of the layer table below. **Rank** is the layer's number; higher is closer to
  the test.
- **Dependency** (drawn as an **edge**): one class or test file that refers to another.
- **Verdict**: the judgement of one dependency by direction: **good** (green), **sideways** (amber)
  or **wrong** (red). The code and the JSON use `good`, `sideways` and `wrong`.
- **Smell**: a rule in the smell table. **Finding**: one place where a smell occurs, with file and line.

## The layers

Dependencies MUST point from a higher layer to a lower layer.

| Rank | Layer | Extends | Example |
|---|---|---|---|
| 6 | Test | — (`*.spec.ts`, `*.steps.ts`, `features/support/**`) | `cart.steps.ts` |
| 5 | Site | `BaseSite` | `MagicShop` |
| 4 | Flow | `BaseFlow` | `DrawLineFlow` |
| 3 | Page | `BasePage` | `CartPage` |
| 2 | Partial | `BasePartial` (planned in `add-base-partial-for-cross-page-ui.md`) | `GlobalHeaderPartial` |
| 1 | Element / Filter | `BaseElement`, `BaseFilter` | `ButtonElement` |

## Dependency colours

| Colour | Meaning | Example |
|---|---|---|
| Green, flowing | Higher layer to lower layer | Flow → Page, Page → Element |
| Green | Flow → Flow (a flow composes a flow) | `CheckoutFlow` → `LoginFlow` |
| Amber | Same layer, sideways | Page → Page |
| Red, flashing | Lower layer to higher layer | Page → Flow, Element → Page, Page → Site subclass, anything → Test |

`BasePage` takes a `BaseSite` in its constructor. That reference to the **base** class is not a red
edge. A reference to a **concrete** site class (`MagicShop`) from a page or flow is red, because the
page then knows which site owns it.

## Class resolution

The scanner MUST resolve class references with a `ts.Program` type checker. It MUST NOT match classes
by name. The prototype matches by name, so two classes with one name in one suite collide.

## Smells the tool detects

| Id | Severity | Rule |
|---|---|---|
| `wrong-direction` | error | A dependency from a lower layer to a higher layer. |
| `sideways` | warning | A page that depends on another page. Navigation between pages belongs in a flow. |
| `cycle` | error | Two or more site-model classes that depend on each other. |
| `test-bypasses-model` | error | A test that uses `page`, `locator(`, `getBy*(` or `$(` directly instead of the site model. Matches `intake/golden-steps-through-site.md`. |
| `raw-locator-in-page` | warning | A page method body that calls `locator(`, `getBy*(` or `$(` instead of using a registered element. |
| `assertion-in-model` | warning | A site, flow, page or element that imports `expect` or `assert`. Assertions belong in tests. |
| `hard-wait` | warning | `waitForTimeout(` or `setTimeout(` anywhere in the suite. |
| `unused-page` | info | A page that the site registers but that no test and no flow refers to, directly or through `getPage`. Matches `saturday-test-advisor`. |
| `god-page` | warning | A page with more than 20 public members or 200 lines. |

## Acceptance Criteria

### Command line
- [ ] Given a directory with a Saturday suite, when the user runs `saturday-atlas scan <dir> --out
      atlas.html`, then the tool writes one HTML file and exits 0.
- [ ] Given `--json <path>`, when the tool scans, then it also writes JSON with the top-level keys
      `meta`, `nodes`, `edges` and `findings`. This JSON is the contract for scanners in other languages.
- [ ] Given `--fail-on error`, when any finding has severity `error`, then the tool exits 1.
- [ ] Given `--fail-on warning`, when any finding has severity `error` or `warning`, then the tool exits 1.
- [ ] Given an unknown `--fail-on` value, when the tool starts, then it exits 2 with a usage message.

### Resolution
- [ ] Given two classes with the same name in different files, when the tool scans, then each
      reference links to the class that file imports.
- [ ] Given an aliased import (`import { CartPage as Cart }`), when the tool scans, then the edge
      targets `CartPage`.
- [ ] Given a re-export through an `index.ts` barrel, when the tool scans, then the edge targets the
      class that declares it.
- [ ] Given a flow that calls `getPage('cartPage')` and a site that registers `cartPage`, when the tool
      scans, then the flow links to that page.

### Verdicts
- [ ] Given a dependency from a higher layer to a lower layer, when the tool scans, then its verdict is
      `good`.
- [ ] Given a flow that depends on a flow, when the tool scans, then its verdict is `good`.
- [ ] Given a page that depends on another page, when the tool scans, then its verdict is `sideways`.
- [ ] Given a dependency between two classes in one layer other than Flow, when the tool scans, then
      its verdict is `sideways`.
- [ ] Given a dependency from a lower layer to a higher layer, when the tool scans, then its verdict is
      `wrong`.
- [ ] Given a page whose constructor takes `BaseSite`, when the tool scans, then it reports no edge to
      `BaseSite`. Given a page that refers to a concrete site class, then that edge is `wrong`.

### Smells
- [ ] Given each smell in the smell table, when the tool scans a suite that has it, then it reports a
      finding with that smell's id, its severity, the file and the line.
      `fixtures/tangled-suite` MUST hold at least one case of every smell, `god-page` included.

### Page
- [ ] Given the HTML file, when the user opens it from disk, then it makes zero network requests.
- [ ] Given the HTML file, when the user opens it, then each class and each test file that touches the
      site model is a node in its layer's column.
- [ ] Given a `good` edge, when the page renders, then the edge is green and animates in its direction.
- [ ] Given a `sideways` edge, when the page renders, then the edge is amber and does not flash.
- [ ] Given a `wrong` edge, when the page renders, then the edge is red and flashes.
- [ ] Given the browser asks for reduced motion, when the page renders, then no edge animates and red
      edges stay red.
- [ ] Given the user clicks a node, then the map dims every node and edge not connected to it, and the
      panel lists its dependencies, its dependents, its registered elements and its findings.
- [ ] Given the user clicks a finding, then the map selects the node it is about and the panel shows
      the file and line.
- [ ] Given the user switches on "Problems only", then the map hides every green edge and every node
      with no finding and no amber or red edge.
- [ ] Given a selector or file name that holds `<script>`, when the page renders, then it shows the
      text as written and runs no script.
- [ ] Given a scanned suite, when the tool writes the HTML file, then the file holds no source line
      except the line each finding quotes.

## Edge Cases and Failure Modes

- [ ] Given a directory that does not exist, when the tool runs, then it exits 2 with a message and
      writes no file.
- [ ] Given a directory with no Saturday classes, when the tool runs, then it writes an empty map and
      exits 0.
- [ ] Given a file with a syntax error, when the tool scans, then it reports the file on stderr and
      scans the rest.
- [ ] Given a symbolic link that points outside the directory, when the tool scans, then it does not
      follow it.

## Non-Functional Requirements

- The tool MUST scan `apps/ye-olde-magic-shop` in less than 5 s on CI.
- The HTML file for 200 nodes MUST be smaller than 1 MB.
- Code MUST keep cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines (framework rules).

## Out of Scope

- Running the tests, or reading coverage or trace data. The atlas reads source only.
- Ports to C#, Python or Java. The graph JSON is the contract a port's scanner writes to.
- Fixing smells. The atlas reports; `golden-*` work orders and agents fix.
- A hosted server. The output is a static file a CI job can keep as an artifact.
- Element instances as nodes (decision 3).
- Publishing to npm. The package stays out of the publish job in this iteration.

## Decisions

Oscar decided 2026-12-30:

1. **Name.** The package is `@orieken/saturday-atlas`, with the CLI `saturday-atlas`.
2. **Amber.** Keep amber for sideways page → page edges, next to green and red.
3. **Element nodes.** Show element **classes** (`ButtonElement`) as nodes, and list element
   **instances** in the page's panel. Revisit when a suite with many custom elements needs instances.

## Hypothesis and Target Metric

We believe the atlas will move the magic shop's `test-bypasses-model` findings from 20 to 0, measured
by the `findings` in the JSON of the CI atlas artifact. After that, `--fail-on error` in CI MUST keep
the count at 0.

Open question: the target date. It depends on when `intake/golden-steps-through-site.md` runs; Oscar
sets it.

## Trust Boundaries

The scanner reads files under one directory the user names and writes one or two files. It makes no
network call. The HTML file embeds the scanned file paths, class names and selectors. It MUST NOT
embed source text beyond the one line each finding quotes. The page MUST escape every string it
renders, because a selector or file name comes from the scanned suite. There is no authentication and
no sensitive data.

## Test Approach

- Vitest unit tests for the domain rules (rank, verdict, each smell) with no file system.
- Vitest tests for the scanner against `packages/saturday-atlas/fixtures/tangled-suite/`, and against
  small sources for resolution cases (same name, alias, barrel).
- One Playwright test (Saturday/Playwright level) that opens the generated HTML for the fixture and
  checks: a red edge exists and flashes; a green edge animates; an amber edge does not flash; clicking a node dims unrelated nodes and the
  panel lists its dependencies; clicking a finding selects its node and shows file and line; "Problems only" hides green edges; reduced motion stops animation; no
  network request; a `<script>` selector shows as text.

## Infrastructure and Deploy Notes

- `.github/workflows/packages.yml` build-and-test runs `pnpm --filter @orieken/saturday-atlas run test`
  and the Playwright test, after `pnpm exec playwright install --with-deps chromium`.
- CI uploads the atlas of `apps/ye-olde-magic-shop` as a build artifact. It does not gate on it yet.
- The package is not added to the publish job in this iteration.
- No environment variables, no secrets, no migrations.

## Prototype results (2026-12-30)

| Suite | Classes | Test files | Green | Amber | Red | Findings |
|---|---|---|---|---|---|---|
| `apps/ye-olde-magic-shop` | 9 | 24 | 28 | 0 | 0 | 20 `test-bypasses-model` (107 lines), 6 `raw-locator-in-page`, 9 `hard-wait` |
| `fixtures/tangled-suite` | 8 | 2 | 18 | 1 | 4 | 13, one or more of each rule except `god-page` |

The magic shop's dependencies all point the right way. Its debt is tests that drive the browser
themselves, which `intake/golden-steps-through-site.md` already plans to fix. The atlas can be that
order's acceptance check: zero `test-bypasses-model` findings under `features/step_definitions/`.
