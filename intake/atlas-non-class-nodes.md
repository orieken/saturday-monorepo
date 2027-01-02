---
intake: 1
id: atlas-non-class-nodes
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
depends-on: [atlas-driver-profiles]
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-non-class-nodes/**]
---

# Map page modules, helpers and custom commands in Saturday Atlas

## Request

> ok lets fix these

"These" are the gaps the benchmark suites in `packages/saturday-atlas/benchmarks/` show. Slice 3 of 4.

## Spec (pinned)

The sections Nodes beyond classes of `features/saturday-atlas-other-frameworks.md` (sha256 `430e0c6623c2e6a5905c38f0f16752303fa589057bb648ecbb9fec7c0efbddd6`). If that
file's digest differs, stop: the spec changed after this order was written. Build on
`packages/saturday-atlas/` as it is on main. Do not build another slice's sections.

Settled: per-test smells that ESLint plugins already find stay out of Atlas (the spec's Decisions).

## Summary

Exported object literals, exported functions and `Cypress.Commands.add` calls become nodes with a `shape`; layer rules gain a `shape` matcher; `cy.<name>()` links to its command; two presets, `cypress` and `functional`, join detection.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec under Nodes beyond classes.
- [ ] `benchmarks/cypress-modules` catches at least 9 of CY-1 to CY-8 (10 rows with CY-1b and CY-6b).
- [ ] `benchmarks/agent-generated` catches AG-1 to AG-5.
- [ ] `benchmarks/playwright-pom` stays at 11 of 11 and `fixtures/tangled-suite` is unchanged.
- [ ] `benchmarks/RESULTS.md` is regenerated in the same PR.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] No new dependency; if one is unavoidable, the `pnpm-lock.yaml` diff stays limited to the atlas importer.
