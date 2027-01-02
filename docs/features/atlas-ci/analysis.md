---
feature: "atlas-ci"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site model", "Atlas", "Finding"]
files_touched: [".github/workflows/packages.yml", "packages/saturday-atlas/README.md", "docs/features/atlas-ci/", "packages/saturday-atlas/package.json", ".github/workflows/playwright-update.yml"]
issue_refs: ["atlas-ci", "atlas-page-test", "atlas-type-resolver", "intake/golden-steps-through-site.md"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: atlas-ci

## Summary

Wires the already-delivered @orieken/saturday-atlas package into .github/workflows/packages.yml's build-and-test job: install the bundled Chromium browser, run the package's Vitest and Playwright page-test suites, scan apps/ye-olde-magic-shop and upload the resulting atlas.html/atlas.json as a build artifact without gating the build on its findings, keep the package out of the publish job, and pin every newly added action step to a commit SHA behind an explicit permissions: block. This is slice 3 of 3 of features/saturday-atlas.md and closes out the CI wiring both prior slices (atlas-page-test, atlas-type-resolver) explicitly deferred to it. Because it modifies a CI workflow file, it is held at Approval Gate #7 before merge.

### Acceptance Criteria

- build-and-test MUST run `pnpm exec playwright install --with-deps chromium`, then @orieken/saturday-atlas's `test` and `test:page` scripts, on every push to main and every pull request.
  - Example: A new 'Install Playwright browsers' step runs `pnpm exec playwright install --with-deps chromium` before any saturday-atlas test step.
  - Example: `test` is the Vitest suite (`vitest run --coverage`); `test:page` is the Playwright suite (`playwright test`) against `tests/page.spec.ts` — package.json confirms both script names.
- build-and-test MUST scan apps/ye-olde-magic-shop and upload the resulting atlas HTML and JSON as a build artifact, without failing the job on any finding the scan reports.
  - Example: Step runs `pnpm --filter @orieken/saturday-atlas run atlas -- scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json` with no `--fail-on` flag.
  - Example: A following step uses actions/upload-artifact (pinned to a commit SHA) to upload packages/saturday-atlas/atlas.html and packages/saturday-atlas/atlas.json.
- @orieken/saturday-atlas MUST NOT appear in the publish job's Build Packages or Publish Packages step lists.
  - Example: The publish job's two multi-line run: blocks (lines 74-85 and 87-103 of packages.yml) keep their current package list unchanged.
- Every new `uses:` step added to packages.yml MUST pin to a full commit SHA with a version comment, and the workflow MUST carry an explicit permissions: block.
  - Example: `actions/upload-artifact@<40-char-sha> # vX.Y.Z`, matching the pinning style already used in .github/workflows/playwright-update.yml.
  - Example: Add `permissions: contents: read` at the workflow level, mirroring playwright-update.yml's precedent, since build-and-test needs no write access.

### Non-Functional Requirements

- **security**: Every new GitHub Actions step this feature adds MUST pin to a full commit SHA (never a floating tag), and the workflow MUST declare an explicit permissions: block scoping the default GITHUB_TOKEN, per iac-conventions.md's GitHub Actions rules.
- **other**: The atlas scan step MUST NOT fail build-and-test on any finding severity, because apps/ye-olde-magic-shop still carries unresolved test-bypasses-model findings that intake/golden-steps-through-site.md, not this slice, is scoped to fix.

## Proposed Fitness Functions

- **build-and-test fails if @orieken/saturday-atlas's Vitest or Playwright page-test suite fails.**
  - **Verification**: CI: packages.yml build-and-test job step exit status (no `|| true` on the test or test:page steps).
  - **Owner**: DevOps
- **Every new workflow `uses:` step is pinned to a commit SHA, not a floating tag.**
  - **Verification**: Manual review against iac-conventions.md during code-reviewer's pass; no automated workflow-pin linter (e.g. actionlint, zizmor) exists in this repo yet.
  - **Owner**: DevOps
- **build-and-test carries an explicit permissions: block scoping GITHUB_TOKEN.**
  - **Verification**: Manual review against iac-conventions.md during code-reviewer's pass; no automated workflow-permissions linter exists in this repo yet.
  - **Owner**: DevOps
- **The atlas artifact for apps/ye-olde-magic-shop is produced and retrievable from every build-and-test run that reaches the upload step.**
  - **Verification**: CI: actions/upload-artifact step succeeds and the artifact appears in the run's Artifacts list.
  - **Owner**: DevOps

## Out of Scope

- Gating the build on the atlas's findings (--fail-on) — deferred until apps/ye-olde-magic-shop's test-bypasses-model findings reach zero (intake/golden-steps-through-site.md).
- Adding @orieken/saturday-atlas to the publish job or to npm publishing.
- Re-pinning the three pre-existing uses: steps (actions/checkout@v4, pnpm/action-setup@v3, actions/setup-node@v4) to a commit SHA — the claim scopes pinning to newly added steps only.
- Any change to the atlas scanner, renderer, or domain-rule source (src/**) — already delivered in the atlas-type-resolver and atlas-page-test slices.
- Any change to apps/ye-olde-magic-shop itself.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: CI/Build Pipeline (.github/workflows/packages.yml), Test Automation

### Domain Events (Event Storming Lite)

- **Commands**: None
- **Events Produced**: None
- **Owning Aggregates**: None
- **Read Models / Projections**: None

### Affected Components

- `.github/workflows/packages.yml` — build-and-test job needs new steps (Playwright browser install, saturday-atlas test + test:page, atlas scan of apps/ye-olde-magic-shop, artifact upload) and an explicit permissions: block; publish job must stay unchanged so saturday-atlas stays out of it.
- `packages/saturday-atlas/README.md` — Document the new CI behavior (test + test:page run in CI, the atlas artifact upload) and the --with-deps difference from the already-documented local prerequisite.
- `docs/features/atlas-ci/` — Permanent delivery record the orchestrator persists after this pipeline completes (CLAUDE.md's Documentation Persistence Convention); no action needed from this stage beyond producing the artifacts that land there.
- `packages/saturday-atlas/package.json` — Reference only — confirms the 'test', 'test:page' and 'atlas' script names the new CI steps invoke; this task does not modify it.
- `.github/workflows/playwright-update.yml` — Reference only — the in-repo precedent for SHA-pinned uses: steps and an explicit permissions: block; this task does not modify it.

### Data Model Changes

None

### API Changes

None

### New Dependencies

None

## Task List

None

### Developer Tasks

1. Add a step to packages.yml's build-and-test job, after `pnpm install --frozen-lockfile` and before any saturday-atlas test step, that runs `pnpm exec playwright install --with-deps chromium`.
2. Add `pnpm --filter @orieken/saturday-atlas run test` as a step (or added line in the existing Test Packages step) in build-and-test.
3. Add a step running `pnpm --filter @orieken/saturday-atlas run test:page` after the Playwright browser install step.
4. Add a step running `pnpm --filter @orieken/saturday-atlas run atlas -- scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json` (cwd packages/saturday-atlas) with no --fail-on flag.
5. Add a step using actions/upload-artifact, pinned to a full commit SHA with a version comment, that uploads packages/saturday-atlas/atlas.html and packages/saturday-atlas/atlas.json.
6. Add an explicit `permissions: contents: read` block to packages.yml (workflow level), since none exists today — follow playwright-update.yml's precedent.
7. Leave the publish job's Build Packages and Publish Packages step lists unchanged so @orieken/saturday-atlas is absent from both.
8. Leave the three pre-existing uses: steps (actions/checkout@v4, pnpm/action-setup@v3, actions/setup-node@v4) unpinned — out of scope for this task.

### QA Tasks

1. Verify locally that `pnpm --filter @orieken/saturday-atlas run atlas -- scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json` exits 0 and writes both files, before trusting the CI step.
2. Review the edited packages.yml against all four acceptance criteria: test + test:page run, scan + upload happen without --fail-on, saturday-atlas absent from publish, new uses: steps SHA-pinned with a permissions: block present.
3. Confirm `pnpm --filter @orieken/saturday-atlas run test` and `run test:page` both still pass standalone (regression check — this task changes no test or source file).

### Tech Writer Tasks

1. Add a short 'Continuous Integration' section to packages/saturday-atlas/README.md documenting that packages.yml's build-and-test job runs `test` and `test:page` after `pnpm exec playwright install --with-deps chromium`, and uploads atlas.html/atlas.json scanned from apps/ye-olde-magic-shop as a build artifact without failing the build.
2. Note why CI's install command carries --with-deps while the README's existing local prerequisite (`pnpm exec playwright install chromium`) does not — CI runners lack the OS-level browser dependencies a developer's machine usually already has.

### DevOps Tasks

1. Verify actions/upload-artifact's permission requirements at the pinned version against the new permissions: block; confirm `contents: read` is sufficient or document the narrower permission needed.
2. Set an explicit, bounded `retention-days` on the uploaded atlas artifact rather than relying on the repository default.
3. Confirm this CI change is held at Approval Gate #7 (approval-gates.md — 'Wiring a New Fitness Function' / 'add to CI') and that the human's 'approve fitness function' or 'add to CI' confirmation is recorded before the workflow change merges.
4. Confirm the new steps run only inside build-and-test, never inside publish, so no secret-bearing job gains new third-party action exposure.

## Edge Cases and Risks

- A prior step in build-and-test (dependency install, package build, or another package's test) fails before the atlas scan/upload steps run.: Default GitHub Actions fail-fast behavior skips the remaining steps, so no atlas artifact uploads for that run. The acceptance criteria don't require the artifact under this condition; flagged as an open question for whether debugging red builds later needs `if: always()` on the scan/upload steps.
- The `pnpm --filter @orieken/saturday-atlas run atlas` script is invoked without a `--` separator before its CLI arguments.: pnpm would swallow the flags itself rather than passing them to the script, so the scan would silently receive no arguments. The new step MUST use `pnpm --filter @orieken/saturday-atlas run atlas -- scan ...`.
- A pull_request event from a fork triggers the new steps.: None of the new steps read a secret, so no secret exposure risk is added; the publish job (which uses NODE_AUTH_TOKEN) stays gated on push to main only and is unchanged by this task.

## Definition of Done

- build-and-test runs `pnpm exec playwright install --with-deps chromium`, then @orieken/saturday-atlas's test and test:page scripts, on every push to main and every pull request.
- build-and-test scans apps/ye-olde-magic-shop and uploads the resulting atlas.html and atlas.json as a build artifact, with no --fail-on flag on the scan step.
- @orieken/saturday-atlas appears in neither the publish job's Build Packages nor Publish Packages step lists.
- Every newly added uses: step pins to a full commit SHA with a version comment; the workflow carries an explicit permissions: block.
- packages/saturday-atlas/README.md documents the CI behavior (test + test:page in CI, the uploaded atlas artifact, and the --with-deps difference from the local prerequisite).
- code-reviewer has approved the workflow and README changes against ARCHITECTURE_RULES.md and iac-conventions.md's GitHub Actions rules.
- Human approval for Approval Gate #7 ('approve fitness function' or 'add to CI') is recorded before the workflow change merges.
