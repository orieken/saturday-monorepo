---
feature: "atlas-ci"
bounded_context: ""
domain_terms: []
files_touched: ["scripts/packages-workflow.test.sh"]
issue_refs: ["atlas-ci"]
linked_adrs: []
linked_kis: []
---

# QA Report: atlas-ci

## Test Files Created

- scripts/packages-workflow.test.sh

## Test Files Modified

None

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 4/4
- Total new tests: 19
- Statement coverage, lowest unit: **99.0%** (`packages/saturday-atlas (vitest run --coverage, pre-existing suite — no source lines changed by this slice)`)
  - `packages/saturday-atlas (vitest run --coverage, pre-existing suite — no source lines changed by this slice)`: 99.0%

## Test Results

- Passed: 99
- Failed: 0
- Skipped: 0

## Accessibility Check

None

## Bugs Found

None

## Known Gaps

None

## Notes for Tech Writer

- packages/saturday-atlas/README.md's 'Testing the generated page' section (~line 68-88) documents `pnpm exec playwright install chromium` for local use only. Add that CI's new 'Install Playwright browsers' step uses `--with-deps chromium` instead, and why: a bare GitHub-hosted runner needs the OS-level browser dependencies --with-deps installs, which a developer's machine usually already has.
- Document that build-and-test now scans apps/ye-olde-magic-shop with the atlas CLI and uploads packages/saturday-atlas/atlas.html and atlas.json as a build artifact named 'saturday-atlas-ye-olde-magic-shop' — with no --fail-on flag, so findings are surfaced for review but never fail the build.
- @orieken/saturday-atlas is intentionally absent from the publish job's Build/Publish Packages lists (verified by scripts/packages-workflow.test.sh) — it is not yet published to npm; no README claim should imply otherwise.
