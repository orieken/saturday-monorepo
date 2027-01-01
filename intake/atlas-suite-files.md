---
intake: 1
id: atlas-suite-files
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
depends-on: []
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-suite-files/**]
---

# Read Cypress and WebdriverIO suite files correctly in Saturday Atlas

## Request

> ok lets fix these

"These" are the gaps the benchmark suites in `packages/saturday-atlas/benchmarks/` show. Slice 1 of 4.

## Spec (pinned)

The sections Files and test paths, and Correctness fixes of `features/saturday-atlas-other-frameworks.md` (sha256 `430e0c6623c2e6a5905c38f0f16752303fa589057bb648ecbb9fec7c0efbddd6`). If that
file's digest differs, stop: the spec changed after this order was written. Build on
`packages/saturday-atlas/` as it is on main. Do not build another slice's sections.

Settled: per-test smells that ESLint plugins already find stay out of Atlas (the spec's Decisions).

## Summary

Atlas reads `.js`, `.mjs` and `.cjs` files, skips build and Cypress output folders, knows `*.cy.*` and `*.e2e.*` test names, resolves `export default new XPage()` to its class, drops shared base classes and World classes as nodes, and draws no test-to-test edges.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec under Files and test paths and Correctness fixes.
- [ ] `benchmarks/wdio-getters` catches WD-1, WD-1b and WD-5 and reports no `unused-page` except WD-6b.
- [ ] `benchmarks/saturday-structured` reports no finding; `apps/ye-olde-magic-shop` loses its two World-class red edges and nothing else changes.
- [ ] `fixtures/tangled-suite` still gives 18 green, 1 amber, 4 red and the same findings.
- [ ] `benchmarks/RESULTS.md` is regenerated with `pnpm --filter @orieken/saturday-atlas run benchmark` in the same PR.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] No new dependency; if one is unavoidable, the `pnpm-lock.yaml` diff stays limited to the atlas importer.
