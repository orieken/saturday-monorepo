---
intake: 1
id: atlas-ci
type: chore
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
depends-on: [atlas-page-test]
budget:
  max-attempts: 2
  max-usd: 15
  max-hours: 2
scope:
  paths: [.github/workflows/packages.yml, packages/saturday-atlas/README.md, docs/features/atlas-ci/**]
---

# Run Saturday Atlas in CI

## Request

> Start the pipeline for Saturday Atlas.

## Spec (pinned)

Slice 3 of 3 of `features/saturday-atlas.md` (sha256 `14c75ec55fa9feefd5e9d6bf055b58832e534c26d384ea0b24b3d8ece8e87774`). If that file's digest differs,
stop.

## Summary

The spec's **Infrastructure and Deploy Notes**: CI runs the package's tests and its page test, and
keeps the magic shop's atlas as a build artifact. This adds a CI check, so it waits at approval gate 7.

## Acceptance Criteria

- [ ] `.github/workflows/packages.yml` build-and-test runs `pnpm --filter @orieken/saturday-atlas run test`
      and the page test, after `pnpm exec playwright install --with-deps chromium`.
- [ ] The job uploads the atlas HTML and JSON of `apps/ye-olde-magic-shop` as an artifact. It does not
      fail the build on the shop's findings yet.
- [ ] The package stays out of the publish job.
- [ ] New action steps pin to a commit SHA and the job keeps an explicit `permissions:` block.
