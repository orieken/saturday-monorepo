---
type: feature
status: ready
created: 2027-01-02
requested-by: oscar
depends-on: [saturday-atlas-other-frameworks]
---

# Catch Saturday test smells in the editor with our own ESLint plugin (eslint-plugin-saturday)

## Request

> if we can put the smells in the eslint plugin lets do that

This follows the Decision in `features/saturday-atlas-other-frameworks.md`: per-test smells stay
with ESLint plugins, and Atlas keeps the graph. It also takes over the held order
`intake/golden-lint-and-exemplars.md` ("Add a lint so the next agent cannot regress the golden
tests, and a GOLDEN.md naming them").

## Summary

Add `packages/eslint-plugin-saturday`, published as `@orieken/eslint-plugin-saturday`. It reports,
line by line and in the editor, the test smells that the public ESLint plugins for Playwright,
Cypress and WebdriverIO do not find. Some rules share an id with an Atlas finding, so a person sees
the same name in both tools. Atlas still owns every smell that needs more than one file: wrong
direction, cycles, sideways calls, unused pages and candidate pages.

## Who finds what

| Smell (benchmark ids) | Found by |
|---|---|
| Fixed wait (PW-3, PW-8, CY-3, CY-8, WD-3, WD-8, UN-3a, UN-3b) | public plugins: `playwright/no-wait-for-timeout`, `cypress/no-unnecessary-waiting`, `wdio/no-pause` |
| Test with no assertion (UN-6) | `playwright/expect-expect` |
| Branch inside a test (AG-6) | `playwright/no-conditional-in-test` |
| Test drives the browser itself (AG-1 to AG-4, CY-7, PW-7, WD-7, UN-1, UN-2) | `saturday/test-bypasses-model`, and Atlas |
| Assertion inside the model (AG-5, CY-4, PW-4, WD-4) | `saturday/assertion-in-model`, and Atlas |
| Locator built inside a model method (CY-2, PW-2, PW-4b, WD-2) | `saturday/raw-locator-in-page`, and Atlas |
| Page class with too many public members (CY-6, PW-6, WD-6) | `saturday/god-page`, and Atlas |
| Position-based XPath (UN-5) | `saturday/brittle-selector` |
| `try`/`catch` that turns a failure into a pass (UN-7) | `saturday/swallowed-failure` |
| Password literal or fallback (AG-8, UN-8) | `saturday/hardcoded-credentials` |
| Test writes app state through `window` (CY-9) | `saturday/app-action` |
| Serial mode, tests that depend on order (UN-9) | `saturday/test-order-dependency` |
| File in the site folder not named `name.type.ts` (golden rule) | `saturday/site-file-names` |
| Text or CSS-structure locator in the site folder (golden rule) | `saturday/structural-locator-in-model` |
| Wrong direction, cycle, sideways, unused page, candidate page | Atlas only (needs the whole suite) |
| A page or flow not registered on the site (golden rule) | Atlas only (needs the whole suite) |

## Domain Language

| Term | Meaning |
|---|---|
| Layer | Where a file sits: `test` (spec or step file), `model` (site, page, element, flow, partial) or `other`. |
| Layer globs | The settings that map file paths to layers: `settings.saturday.layers`. |
| Preset | A shared config: `recommended` (Saturday layout), `page-object`, `cypress`, `webdriverio`. |
| Driver call | A call that reaches the browser directly: `page.locator`, `page.getBy*`, `page.click`, `cy.get`, `cy.contains`, `$()`, `$$()`, `browser.$`. |
| Suppression | An entry in ESLint's `eslint-suppressions.json` (bulk suppressions, ESLint 9.24 and later) for a violation that existed before a rule was turned on. |

## Slices

| Slice | Covers |
|---|---|
| 1a. `eslint-plugin-saturday-core` | The package, layer settings, presets, `test-bypasses-model`, `assertion-in-model`, and the benchmark harness. |
| 1b. `eslint-plugin-saturday-locators` | `raw-locator-in-page`, `god-page`, and the demo tape. Depends on 1a. |
| 2. `eslint-plugin-saturday-hygiene` | `brittle-selector`, `swallowed-failure`, `hardcoded-credentials`, `app-action`, `test-order-dependency`, `site-file-names`, `structural-locator-in-model`. Depends on 1b. |
| 3. `magic-shop-saturday-lint` | Turn the plugin on in `apps/ye-olde-magic-shop` with bulk suppressions for today's violations, and write `GOLDEN.md`. Replaces `golden-lint-and-exemplars`. Depends on 2 and on `magic-shop-playwright-lint`. |

## Acceptance Criteria: package and model rules (slices 1a and 1b)

### Package

- [ ] `packages/eslint-plugin-saturday` exports an ESLint flat-config plugin: `rules`, `meta`
      (name, version from `package.json`) and `configs` with `recommended`, `page-object`, `cypress`
      and `webdriverio`.
- [ ] Peer dependency: `eslint` `^9.24.0 || ^10.0.0`. Develop and test against eslint 9.39.5, the
      version `magic-shop-playwright-lint` uses, so the lockfile holds one eslint. Rules parse
      TypeScript and JavaScript through `typescript-eslint`'s parser; no rule needs type
      information.
- [ ] `settings.saturday.layers` takes `test`, `model` and `ignore` glob lists. Each preset sets
      defaults:

      | Preset | `test` | `model` |
      |---|---|---|
      | `recommended` | `**/step_definitions/**`, `**/*.steps.*`, `tests/**/*.spec.*` | `lib/site/**` |
      | `page-object` | `**/*.spec.*`, `**/*.test.*` | `**/pages/**`, `**/*Page.*`, `**/flows/**` |
      | `cypress` | `cypress/e2e/**`, `**/*.cy.*` | `cypress/pages/**`, `cypress/support/commands.*` |
      | `webdriverio` | `test/specs/**`, `**/*.e2e.*` | `test/pageobjects/**` |

- [ ] A file that matches no glob is `other`, and layer rules skip it.
- [ ] Every preset turns on every `saturday/*` rule at the severity the rule lists.
      `site-file-names` is on only in `recommended`.
- [ ] Every rule has `meta.docs.url` pointing at its page in the package README, a `messageId`,
      and a message that names the fix in one sentence.

### Rules

A driver call is a call whose receiver is `page`, `this.page`, `cy` or `browser`, or a bare `$` or
`$$` call. A call on `this.locator` or another element's locator is not a driver call.

Slice 1a:

- [ ] `test-bypasses-model`: in a `test` file, report each driver call. Option `allow` (array of
      call names). Default severity in `recommended`: `error`.
- [ ] `assertion-in-model`: in a `model` file, report `expect(`, `.should(`, `assert.*`, and an
      import of `expect` from `@playwright/test`, `chai` or `node:assert`. Severity `error`.

Slice 1b:

- [ ] `raw-locator-in-page`: in a page file (a `model` file that is not `*.element.*`), report a
      driver call inside a method body when the selector is a literal written there. A locator
      assigned to a class field or a top-level constant is allowed. A getter whose body only
      returns one driver call counts as a field. Severity `warning`.
- [ ] `god-page`: in a `model` file, report a class or exported object with more than `max`
      public members (default 15). Count methods, properties and accessors (a get/set pair counts
      once). Do not count the constructor or `private`, `protected` or `#` members. In an object
      literal, count every property. Severity `warning`.
- [ ] Each rule has `RuleTester` tests with at least 3 valid and 3 invalid cases, one of them taken
      from a benchmark suite.

### Benchmark harness

- [ ] `pnpm --filter @orieken/eslint-plugin-saturday run benchmark` runs ESLint over each suite in
      `packages/saturday-atlas/benchmarks/`, with the suite folder as the base path and this
      config:

      | Suite | Preset | Layer overrides |
      |---|---|---|
      | `playwright-pom` | `page-object` | none |
      | `cypress-modules` | `cypress` | none |
      | `wdio-getters` | `webdriverio` | none |
      | `saturday-structured` | `recommended` | none |
      | `agent-generated`, `unstructured` | `page-object` | `model: ['tests/helpers/**']` |

      The public plugin for the driver (Playwright, Cypress or WebdriverIO) runs too. The harness
      writes `packages/eslint-plugin-saturday/benchmarks/RESULTS.md` and always exits 0.
- [ ] An id is caught when at least one report of its mapped rule is in the id's `file`, and on the
      `marker` line when the id has a marker. A `saturday/*` report that matches no id is
      unexpected. Public-plugin rows are listed in the results and are not gated.
- [ ] After each slice, every id mapped to that slice's rules is caught, and `saturday-structured`
      has no unexpected `saturday/*` report.

## Acceptance Criteria: hygiene rules (slice 2)

- [ ] `brittle-selector`: report an XPath string with a positional step (`[2]`, `[last()]`) or more
      than 3 `/` steps, in any layer. An XPath string starts with `//`, `(//`, `./` or `xpath=`.
      Severity `error`.
- [ ] `swallowed-failure`: report a `try` whose block holds an assertion or a driver call and whose
      `catch` does not rethrow. Severity `error`.
- [ ] `hardcoded-credentials`: report a string literal assigned to, or used as the fallback
      (`??`, `||`) of, a name that matches `/pass(word)?|secret|token|api[-_]?key/i`. A name is a
      variable, a property key, a class field or a parameter default. Also report a literal passed
      as the value to `fill`, `type` or `setValue` when the selector argument matches the pattern.
      Report the name only, never the value. Severity `error`.
- [ ] `app-action`: in a `test` file, report `cy.window().its(…).invoke(…)`, and any assignment to
      `window.*` inside `page.evaluate`, `cy.window().then` or `browser.execute`. Severity
      `warning`.
- [ ] `test-order-dependency`: report `test.describe.serial`, `describe.configure({ mode:
      'serial' })` and `test.describe.configure({ mode: 'serial' })`. Severity `warning`.
- [ ] `site-file-names`: in a `model` file under `lib/site/`, report a file name that is not
      `kebab-name.type.ts`, where type is `site`, `page`, `element`, `flow`, `partial` or `filter`.
      Severity `warning`.
- [ ] `structural-locator-in-model`: in a `model` file, report a locator by text (`getByText`,
      `cy.contains`, `text=`) or by CSS structure (`>`, `:nth-child`, `:nth-of-type`). Check only
      selector arguments: arguments of driver calls and `registerElement`, and fields named
      `*Selector`. Severity `warning`.
- [ ] The harness shows every slice 2 id as caught, and still no unexpected `saturday/*` report on
      `saturday-structured`.

## Acceptance Criteria: the magic shop (slice 3)

- [ ] `apps/ye-olde-magic-shop/eslint.config.*` adds `saturday.configs.recommended` next to the
      Playwright plugin that `magic-shop-playwright-lint` adds, and sets every `saturday/*` rule to
      `error` there. ESLint bulk suppressions record only `error` violations (checked in eslint
      10.17.0 `lib/services/suppressions-service.js`), so a `warning` rule could never fail.
- [ ] Record today's violations in `apps/ye-olde-magic-shop/eslint-suppressions.json` by running
      `eslint --suppress-rule saturday/<rule>` once per `saturday/*` rule, not `--suppress-all`.
      The `lint` script fails on any new violation. The PR lists the suppressed count per rule.
- [ ] A PR that fixes a suppressed violation MUST run `eslint --prune-suppressions` in the same
      PR: ESLint exits 2 when a suppression no longer occurs. The app README says so.
- [ ] A `files` block for `tests/reagent-map-pan-zoom.spec.ts` and `tests/map.spec.ts` turns off
      `saturday/test-bypasses-model`, with a comment that says why: those specs drive map gestures
      directly on purpose.
- [ ] `GOLDEN.md` at the repository root lists, per kind (site, page, element, flow, step file,
      feature file, Playwright spec), the exemplar file and one sentence on what it shows. An
      exemplar file has no suppressions. Where no file qualifies, write "none yet".

## Edge Cases

- A file matches both a `test` and a `model` glob: `test` wins, and the README says so.
- A page object written as an exported object literal (Cypress modules): `god-page` and
  `raw-locator-in-page` treat the object's methods like class methods.
- `export default new XPage()` (WebdriverIO): the class body is checked like any other class.
- A `.js`, `.mjs` or `.cjs` file: checked like `.ts`.
- `hardcoded-credentials` in a fixture that is meant to hold a fake password: suppress the line with
  an `eslint-disable-next-line` comment that gives the reason.

## Non-Functional Requirements

- Linting the magic shop with the plugin adds less than 2 s to `pnpm lint` on CI: the median of 3
  CI runs, with and without the saturday config.
- No rule needs type information, a network or a browser.
- Cyclomatic complexity below 7 per function; at least 85% coverage on changed lines.
- The `pnpm-lock.yaml` diff stays limited to the new importer and the apps that use it.

## Test Approach

`RuleTester` unit tests per rule (Vitest). The benchmark harness is the acceptance check. Slice 3
runs the magic shop's `lint` script. No Saturday or Sunday suite is involved.

## Documentation and demo

- The package README: install, the four presets, the layer settings, and one section per rule
  (what it reports, why, how to fix, options). `docs/writing-docs.md` style.
- Demo (slice 1b, VHS tape `packages/eslint-plugin-saturday/demo/lint.tape`): run ESLint with the
  plugin on `benchmarks/playwright-pom` and show the `saturday/*` reports. Slice 3 adds
  `apps/ye-olde-magic-shop/demo/saturday-lint.tape`: `pnpm lint` passing, then failing on a new raw locator in a step file.
- Follow `.claude/skills/document-feature/SKILL.md`. GIFs are committed only after review.

## Out of Scope

- Autofixes. Suggestions (`hasSuggestions`) are allowed where the fix is certain.
- Rules that need the whole suite (Atlas covers them).
- Applying the plugin to apps other than the magic shop.
- Publishing to npm.

## Hypothesis and Target Metric

We believe line-level reports in the editor stop the smells before a PR. We will know when, by
2027-03-31, no magic shop PR adds a suppression and Atlas's baseline shows no new finding that a
`saturday/*` rule covers.

## Trust Boundaries

None: the plugin reads source files only. `hardcoded-credentials` never prints a matched value.

## Infrastructure and Deploy Notes

No env vars, secrets or migrations. Slice 3 adds no CI job: the magic shop's existing lint step
(from `magic-shop-playwright-lint`) runs it.

After slice 3 merges, Oscar sets `intake/golden-lint-and-exemplars.md` to superseded; an order's
frontmatter belongs to a person, not to the factory. `golden-steps-through-site` stays on hold;
when it runs, it prunes the suppressions it fixes.

## Decisions

- Per-test smells go in ESLint plugins: the public ones first, our own plugin for the rest (Oscar,
  2027-01-02: "if we can put the smells in the eslint plugin lets do that").
- Rules that Atlas also reports keep Atlas's rule id, so both tools use one name for one smell.
- The plugin takes over `golden-lint-and-exemplars`; adoption uses ESLint bulk suppressions, so the
  lint passes today and fails on anything new.

## Open Questions

- None for slice 1.
