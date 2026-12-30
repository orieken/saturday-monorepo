---
type: feature
status: draft
created: 2026-12-30
requested-by: oscar
---

# Saturday Atlas: a map of a test suite's site model

> Status: **draft, with a working prototype** in `packages/saturday-atlas/`. The prototype is a spike.
> It shows the shape and the rules. Run this spec through `/spec-writer` before the pipeline delivers
> the real package.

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

## Smells the prototype detects

| Id | Severity | Rule |
|---|---|---|
| `wrong-direction` | error | A dependency from a lower layer to a higher layer. |
| `sideways` | warning | A page that depends on another page. Navigation between pages belongs in a flow. |
| `cycle` | error | Two or more site-model classes that depend on each other. |
| `test-bypasses-model` | error | A test that uses `page`, `locator(`, `getBy*(` or `$(` directly instead of the site model. Matches `intake/golden-steps-through-site.md`. |
| `raw-locator-in-page` | warning | A page method that builds a locator inline instead of registering an element. |
| `assertion-in-model` | warning | A site, flow, page or element that imports `expect` or `assert`. Assertions belong in tests. |
| `hard-wait` | warning | `waitForTimeout(` or `setTimeout(` anywhere in the suite. |
| `unused-page` | info | A registered page that no test and no flow reaches. Matches `saturday-test-advisor`. |
| `god-page` | warning | A page with more than 20 public members or 200 lines. |

## Acceptance Criteria

- [ ] Given a directory with a Saturday suite, when the user runs `saturday-atlas scan <dir> --out
      atlas.html`, then the tool writes one HTML file that opens from disk with no network access.
- [ ] Given the HTML file, when the user opens it, then each class in the site model and each test
      file is a node in its layer's column.
- [ ] Given a dependency from a higher layer to a lower layer, then its edge is green and animates in
      the direction of the dependency.
- [ ] Given a dependency from a lower layer to a higher layer, then its edge is red and flashes.
- [ ] Given the user's system asks for reduced motion, then no edge animates and red edges stay red.
- [ ] Given the user clicks a node, then the map dims every node and edge not connected to it and the
      side panel lists its dependencies, its dependents, its registered elements and its findings.
- [ ] Given the user clicks a finding, then the map selects the node it is about and the panel shows
      the file and line.
- [ ] Given the user wants only the problems, when they switch on "Problems only", then the map hides
      every green edge and every node with no finding.
- [ ] Given `--json <path>`, then the tool also writes the graph and findings as JSON, for CI.
- [ ] Given `--fail-on error`, when any finding has severity `error`, then the tool exits non-zero.

## Out of Scope

- Running the tests, or reading coverage or trace data. The atlas reads source only.
- Ports to C#, Python or Java. The graph JSON is the contract a port's scanner writes to.
- Fixing smells. The atlas reports; `golden-*` work orders and agents fix.
- A hosted server. The output is a static file a CI job can keep as an artifact.

## Open decisions

1. **Name.** `@orieken/saturday-atlas` is a placeholder.
2. **Element nodes.** The prototype shows element **classes** (`ButtonElement`) as nodes and lists
   element **instances** in the page's panel. A suite with many custom elements may want instances.
3. **Amber.** The request asks for red and green only. The prototype adds amber for sideways
   page → page edges, because those are a smell but not a reversed dependency.
4. **Resolution.** The prototype matches classes by name across the scanned files and follows
   `registerPage`/`getPage` names. A type-checker-backed resolver (`ts.Program`) is more exact and
   slower; the real package SHOULD use it.

## Trust Boundaries

The scanner reads files under one directory the user names and writes one or two files. It makes no
network call. The HTML file embeds the scanned file paths, class names and selectors. It MUST NOT
embed source text beyond the one line each finding quotes. The page MUST escape every string it
renders, because a selector or file name comes from the scanned suite.

## Test Approach

- Vitest unit tests for the domain rules (rank, edge colour, each smell) with no file system.
- Vitest tests for the scanner against `packages/saturday-atlas/fixtures/tangled-suite/`, a small
  suite that has one of each smell, and against `apps/ye-olde-magic-shop`.
- One Playwright test that opens the generated HTML, checks a red edge exists, clicks a node and
  checks the panel.

## Prototype results (2026-12-30)

| Suite | Classes | Test files | Green | Amber | Red | Findings |
|---|---|---|---|---|---|---|
| `apps/ye-olde-magic-shop` | 9 | 24 | 28 | 0 | 0 | 20 `test-bypasses-model` (107 lines), 6 `raw-locator-in-page`, 9 `hard-wait` |
| `fixtures/tangled-suite` | 8 | 2 | 18 | 1 | 4 | 13, one or more of each rule except `god-page` |

The magic shop's dependencies all point the right way. Its debt is tests that drive the browser
themselves, which `intake/golden-steps-through-site.md` already plans to fix. The atlas can be that
order's acceptance check: zero `test-bypasses-model` findings under `features/step_definitions/`.
