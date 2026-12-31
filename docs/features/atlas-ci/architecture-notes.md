---
feature: "atlas-ci"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: []
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-ci

## Structural Decisions

### No new package, base class, interface, or layer boundary is introduced; this feature stays within existing CI workflow configuration and does not require an architectural change beyond that.
- **Rationale**: Confirmed by reading .github/workflows/packages.yml and packages/saturday-atlas/package.json directly: build-and-test already uses the `pnpm --filter <pkg> run <script>` pattern repeatedly for other packages, and saturday-atlas's `test`, `test:page`, and `atlas` scripts already exist in its package.json. Adding filtered pnpm steps plus one new `uses:` step (actions/upload-artifact) follows the job's existing structural shape exactly — there is no new abstraction to design.
- **Trade-offs**:
  - None — this decision adds no structural cost.
- **Fitness Function**: judgment-only — Confirmed by reading .github/workflows/packages.yml and packages/saturday-atlas/package.json directly: build-and-test already uses the `pnpm --filter <pkg> run <script>` pattern repeatedly for other packages, and saturday-atlas's `test`, `test:page`, and `atlas` scripts already exist in its package.json. Adding filtered pnpm steps plus one new `uses:` step (actions/upload-artifact) follows the job's existing structural shape exactly — there is no new abstraction to design.
### New steps (Playwright browser install, saturday-atlas `test`, `test:page`, atlas scan, artifact upload) belong in the build-and-test job only; the publish job's Build Packages and Publish Packages run blocks (lines 74-103) stay byte-for-byte unchanged.
- **Rationale**: @orieken/saturday-atlas is a dev-time CI tool, not a package this repo ships to npm. The existing packages.yml already draws this exact boundary — every package in build-and-test's Test Packages block is not necessarily in publish's lists (e.g. saturday-cucumber-starter, saturday-playwright-test-starter are tested but never published). Keeping saturday-atlas out of publish is consistent with that established boundary, not a new one.
- **Trade-offs**:
  - If saturday-atlas is ever published to npm, a later decision will need to add it to publish explicitly — this is not automatic and isn't implied by anything in this feature.
- **Fitness Function**: @orieken/saturday-atlas does not appear in the publish job's Build Packages or Publish Packages run blocks — verified by Manual diff review of .github/workflows/packages.yml lines 74-103 during code-reviewer's pass; no automated workflow-content linter exists in this repo yet
### Pin the new actions/upload-artifact `uses:` step to a full commit SHA with a `# vX.Y.Z` version comment, and add an explicit `permissions: contents: read` block at the packages.yml workflow level, following playwright-update.yml's existing precedent in this same repo rather than inventing a new convention.
- **Rationale**: playwright-update.yml already establishes this exact pattern in-repo: actions/checkout, pnpm/action-setup, and actions/setup-node are all pinned to a 40-char SHA with a version comment, and the workflow declares `permissions: contents: read` at the top level with job-level overrides only where write access is actually needed. Reusing it is lower-risk than designing a new pinning scheme for one feature.
- **Trade-offs**:
  - packages.yml ends this feature with mixed pinning style: the three pre-existing uses: steps (actions/checkout@v4, pnpm/action-setup@v3, actions/setup-node@v4) stay on floating tags per the analyst's explicit scope boundary, while the one new step is SHA-pinned. That inconsistency is intentional scope control, not an oversight, but it is visible in the diff and should be called out in review rather than silently fixed here.
- **Fitness Function**: Every new workflow `uses:` step this feature adds is pinned to a commit SHA, not a floating tag, and packages.yml declares an explicit permissions block — verified by Manual review against iac-conventions.md during code-reviewer's pass; no automated workflow-pin linter (actionlint, zizmor) exists in this repo yet
### The atlas scan step runs with no `--fail-on` flag, so build-and-test's pass/fail status is unaffected by any finding severity against apps/ye-olde-magic-shop.
- **Rationale**: apps/ye-olde-magic-shop carries pre-existing test-bypasses-model findings that intake/golden-steps-through-site.md, not this slice, is scoped to fix. Gating the build on them now would make this unrelated CI-wiring change the thing that breaks the build for an already-known, separately-owned defect.
- **Trade-offs**:
  - Atlas findings become visible only through the uploaded artifact, not through build status — nothing in CI pressures a human to open intake/golden-steps-through-site.md; that visibility gap is accepted deliberately for this slice.
- **Fitness Function**: build-and-test's exit status is independent of atlas scan finding severity — verified by CI: the atlas scan step's run: block carries no --fail-on flag and no `|| exit 1` on findings; code-reviewer confirms by reading the step

## Component Placement

None

## Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: CI/Build Pipeline (.github/workflows/packages.yml), Test Automation

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [NOT_APPLICABLE] Clean Architecture dependency direction (domain -> application -> adapter -> framework) — This feature only touches .github/workflows/packages.yml (CI config) and packages/saturday-atlas/README.md (docs) — no application source code changes. There is no dependency-direction surface to check, so mcp__loom__dependencies_of was not queried. Stated per architect process step 3's instruction to say so when the graph/import check doesn't apply rather than guessing.

## Anti-Pattern Check

None

## Fitness Functions

- **build-and-test fails if @orieken/saturday-atlas's Vitest or Playwright page-test suite fails**
  - **Verification**: CI: packages.yml build-and-test job step exit status (no `|| true` on the test or test:page steps)
  - **Owner**: DevOps
- **Every new workflow `uses:` step is pinned to a commit SHA, not a floating tag**
  - **Verification**: Manual review against iac-conventions.md during code-reviewer's pass; no automated workflow-pin linter (e.g. actionlint, zizmor) exists in this repo yet
  - **Owner**: DevOps
- **build-and-test carries an explicit permissions: block scoping GITHUB_TOKEN**
  - **Verification**: Manual review against iac-conventions.md during code-reviewer's pass; no automated workflow-permissions linter exists in this repo yet
  - **Owner**: DevOps
- **The atlas artifact for apps/ye-olde-magic-shop is produced and retrievable from every build-and-test run that reaches the upload step**
  - **Verification**: CI: actions/upload-artifact step succeeds and the artifact appears in the run's Artifacts list
  - **Owner**: DevOps

## Refactoring Opportunities

None

## Developer Handoff Notes

- Add steps to build-and-test only, after `pnpm install --frozen-lockfile`: Playwright browser install (`pnpm exec playwright install --with-deps chromium`), then saturday-atlas's `test` and `test:page` scripts via `pnpm --filter @orieken/saturday-atlas run test` / `run test:page`.
- Add the atlas scan step with working directory packages/saturday-atlas, no --fail-on flag: `pnpm --filter @orieken/saturday-atlas run atlas -- scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json`.
- Pin the new actions/upload-artifact step to a full 40-char commit SHA with a `# vX.Y.Z` comment, matching playwright-update.yml lines 42-48's exact style — do not invent a new pinning format.
- Add a workflow-level `permissions:
  contents: read` block to packages.yml (none exists today), mirroring playwright-update.yml line 24-25's precedent; build-and-test needs no write access.
- Leave the three pre-existing uses: steps in build-and-test (actions/checkout@v4, pnpm/action-setup@v3, actions/setup-node@v4) unpinned — out of scope for this slice.
- Leave the publish job (lines 54-105) completely untouched — @orieken/saturday-atlas must not appear anywhere in it.

## Open Architectural Questions

- Should the atlas scan/upload steps run with `if: always()` so a prior step's failure doesn't also hide the atlas artifact? This is an implementation choice, not a structural one — either answer is architecturally fine; defaulting to fail-fast unless the human wants debug visibility on red builds.
- Confirm the exact permission actions/upload-artifact needs at the pinned version before finalizing the permissions: block as contents: read alone.
