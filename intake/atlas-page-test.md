---
intake: 1
id: atlas-page-test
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
depends-on: [atlas-type-resolver]
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-page-test/**]
---

# Test the Saturday Atlas page in a browser

## Request

> Start the pipeline for Saturday Atlas.

## Spec (pinned)

Slice 2 of 3 of `features/saturday-atlas.md` (sha256 `14c75ec55fa9feefd5e9d6bf055b58832e534c26d384ea0b24b3d8ece8e87774`). If that file's digest differs,
stop.

## Summary

A Playwright test that generates the atlas of `fixtures/tangled-suite` and checks the page the way a
user sees it. Change the page only where a criterion fails.

## Acceptance Criteria

- [ ] Every criterion under the spec's **Page** heading, each checked by the Playwright test.
- [ ] The checks listed in the spec's **Test Approach** for the Playwright test, zero network requests
      included.
- [ ] The HTML file for 200 nodes is smaller than 1 MB; state the measured size.
- [ ] `pnpm --filter @orieken/saturday-atlas run test:page` runs the test locally after
      `pnpm exec playwright install chromium`.

## Out of Scope

CI wiring (`atlas-ci`).
