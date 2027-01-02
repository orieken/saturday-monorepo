---
intake: 1
id: atlas-type-resolver
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2026-12-30
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: []
budget:
  max-attempts: 2
  max-usd: 35
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-type-resolver/**]
---

# Resolve Saturday Atlas class references with the type checker

## Request

> Start the pipeline for Saturday Atlas.

## Spec (pinned)

Slice 1 of 3 of `features/saturday-atlas.md` (sha256 `14c75ec55fa9feefd5e9d6bf055b58832e534c26d384ea0b24b3d8ece8e87774`). If that file's digest differs,
stop: the spec changed after this order was written. The prototype in `packages/saturday-atlas/`
is the starting point; keep its domain rules, page and CLI.

Settled: package name `@orieken/saturday-atlas`; amber for same-layer edges; element classes, not
instances, as nodes.

## Summary

Replace the scanner's match-by-name with a `ts.Program` type checker, and handle the failure modes
the spec lists.

## Acceptance Criteria

- [ ] The spec's **Resolution** criteria: same name in two files, aliased import, barrel re-export,
      `getPage` through the site's registered name.
- [ ] The spec's **Verdicts** criteria, including "two classes in one layer other than Flow is
      `sideways`" and the `BaseSite` constructor rule.
- [ ] The spec's **Smells** criterion: `fixtures/tangled-suite` gains a `god-page` case, and every
      smell is reported with id, severity, file and line.
- [ ] The spec's **Command line** criteria, including exit 2 for an unknown `--fail-on` value.
- [ ] Every criterion under **Edge Cases and Failure Modes**.
- [ ] "The file holds no source line except the line each finding quotes" (spec, Page).
- [ ] Scanning `apps/ye-olde-magic-shop` takes less than 5 s; state the measured time.

## Out of Scope

The Playwright test of the page (`atlas-page-test`) and CI wiring (`atlas-ci`).

## Re-run

2026-12-30: re-claimed after pre-ship check "ui-suite" failed with exit 3 because Docker was not running on the factory host. No change to the request.

2026-12-30 (second): re-claimed alone after pre-ship ui-suite exit 1 (Chrome "Target crashed" while two orders ran the UI suite at once). golden-flows re-runs after this one ships.
