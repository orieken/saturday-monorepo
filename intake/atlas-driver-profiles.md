---
intake: 1
id: atlas-driver-profiles
type: feature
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
depends-on: [atlas-suite-files]
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-driver-profiles/**]
---

# Recognise Cypress and WebdriverIO browser calls in Saturday Atlas

## Request

> ok lets fix these

"These" are the gaps the benchmark suites in `packages/saturday-atlas/benchmarks/` show. Slice 2 of 4.

## Spec (pinned)

The sections Driver profiles of `features/saturday-atlas-other-frameworks.md` (sha256 `430e0c6623c2e6a5905c38f0f16752303fa589057bb648ecbb9fec7c0efbddd6`). If that
file's digest differs, stop: the spec changed after this order was written. Build on
`packages/saturday-atlas/` as it is on main. Do not build another slice's sections.

Settled: per-test smells that ESLint plugins already find stay out of Atlas (the spec's Decisions).

## Summary

The raw-call, element-definition, fixed-wait and assertion vocabularies move into one profile per driver (`playwright`, `cypress`, `webdriverio`), detected from `package.json` and imports, with `driver` in the config and `--driver`.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec under Driver profiles.
- [ ] The `playwright` profile gives exactly the findings main gives on `fixtures/`, `benchmarks/playwright-pom` and `apps/ye-olde-magic-shop`.
- [ ] `benchmarks/wdio-getters` catches at least 9 of 10 with no false `unused-page`.
- [ ] `benchmarks/RESULTS.md` is regenerated in the same PR.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] No new dependency; if one is unavoidable, the `pnpm-lock.yaml` diff stays limited to the atlas importer.
