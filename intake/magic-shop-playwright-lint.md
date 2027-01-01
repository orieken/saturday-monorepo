---
intake: 1
id: magic-shop-playwright-lint
type: chore
plan: deliver-feature
status: ready
priority: 2
created: 2027-01-01
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: []
budget:
  max-attempts: 2
  max-usd: 25
  max-hours: 2
scope:
  paths: [apps/ye-olde-magic-shop/**, pnpm-lock.yaml, .github/workflows/packages.yml, docs/features/magic-shop-playwright-lint/**]
---

# Lint the magic shop's tests with eslint-plugin-playwright

## Request

> what kind of tooling can we put in place or make to help finding the code smells

Quick win 1 of 2 from the tooling plan: smells inside individual tests belong to ESLint plugins, not
to Atlas (`features/saturday-atlas-other-frameworks.md`, Decisions).

## Summary

`apps/ye-olde-magic-shop` has no ESLint today. Add an ESLint 9 flat config with
`eslint-plugin-playwright`, a `lint` script, and a CI step, so fixed waits, branches in tests and
tests with no assertion show in the editor and on the PR.

## Measured baseline (2027-01-01, eslint 9.39.5, eslint-plugin-playwright 2.12.3, `flat/recommended` on `tests/`, `features/`, `lib/`)

| Rule | Severity | Count | Where |
| --- | --- | ---: | --- |
| `no-standalone-expect` | error | 24 | every `features/step_definitions/` file: Cucumber steps are not `test()` blocks, so this rule is wrong there |
| `no-wait-for-timeout` | warn | 5 | `lib/site/account.page.ts` (2), `lib/site/login.page.ts`, `tests/map.spec.ts`, `tests/reagent-map-pan-zoom.spec.ts` |
| `no-conditional-in-test` | warn | 5 | `tests/example.spec.ts`, `tests/heatmap.spec.ts` (2), `tests/reagent-map-feature-flag.spec.ts` (2) |
| `prefer-web-first-assertions` | error | 2 | `features/step_definitions/inventory.steps.ts` |
| `no-networkidle` | error | 1 | `lib/site/login.page.ts` |
| others | warn | 7 | `prefer-to-have-count` 2, `prefer-hooks-in-order` 2, `prefer-to-have-length`, `expect-expect`, `no-skipped-test` |

`features/support/snippets/ts-snippets-syntax.js` does not parse as a module; ignore it.

## Acceptance Criteria

- [ ] Given `pnpm --filter @orieken/ye-olde-magic-shop run lint`, then ESLint runs
      `eslint-plugin-playwright`'s `flat/recommended` on `tests/**`, and on `features/**` and
      `lib/**` the same config with `no-standalone-expect`, `expect-expect` and the `test()`-block
      rules off.
- [ ] Given the lint run on the finished change, then it reports 0 errors. Fix the 3 real errors
      (`prefer-web-first-assertions` 2, `no-networkidle` 1) in the code, not by config.
- [ ] Given any fix to a test or page, then it follows `.claude/rules/test-repair-contract.md`: no
      assertion removed or weakened, and each fix states what the test could catch before and after.
      A `waitForTimeout` becomes a wait for a condition only where the condition is known; otherwise
      it stays as a warning.
- [ ] Warnings stay visible and do not fail the run. `no-skipped-test` is never silenced: a skip is a
      human decision (approval gate 9).
- [ ] Add a `Lint ye-olde-magic-shop` step to `.github/workflows/packages.yml` build-and-test that
      fails on errors only. This wires a fitness function, so the PR asks for approval gate 7.
- [ ] Given the existing suites, then every scenario and test that passed before passes after.
- [ ] The `pnpm-lock.yaml` diff stays limited to the magic-shop importer and the new packages.
