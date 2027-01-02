---
intake: 1
id: atlas-candidate-pages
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
depends-on: [atlas-non-class-nodes]
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-candidate-pages/**]
---

# Suggest candidate pages for suites with no page model in Saturday Atlas

## Request

> ok lets fix these

"These" are the gaps the benchmark suites in `packages/saturday-atlas/benchmarks/` show. Slice 4 of 4.

## Spec (pinned)

The sections Candidate pages of `features/saturday-atlas-other-frameworks.md` (sha256 `430e0c6623c2e6a5905c38f0f16752303fa589057bb648ecbb9fec7c0efbddd6`). If that
file's digest differs, stop: the spec changed after this order was written. Build on
`packages/saturday-atlas/` as it is on main. Do not build another slice's sections.

Settled: per-test smells that ESLint plugins already find stay out of Atlas (the spec's Decisions).

## Summary

A suite with no page layer gets `candidate-page` findings for selectors three or more tests repeat, a `no-model` finding, dashed candidate nodes in the Page column, and `test-bypasses-model` in each test file that uses a candidate selector.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec under Candidate pages, and every target under Benchmarks.
- [ ] `benchmarks/unstructured` catches UN-1 to UN-4; `benchmarks/agent-generated` catches AG-7.
- [ ] A suite with a page layer (`fixtures/`, `apps/ye-olde-magic-shop`) gets no `candidate-page` or `no-model` finding.
- [ ] `benchmarks/RESULTS.md` is regenerated in the same PR.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] No new dependency; if one is unavoidable, the `pnpm-lock.yaml` diff stays limited to the atlas importer.
