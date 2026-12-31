---
feature: "atlas-ci"
bounded_context: ""
domain_terms: ["Site model", "Atlas", "Finding"]
files_touched: [".github/workflows/packages.yml"]
issue_refs: ["atlas-ci"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-ci

## Files Created

None

## Files Modified

- .github/workflows/packages.yml

## Files Deleted

None

## Interface Design

- build-and-test job: new step 'Install Playwright browsers' (pnpm exec playwright install --with-deps chromium), placed after 'Install dependencies' and before any saturday-atlas test step.
- build-and-test job: 'Test Packages' step gains a trailing line running @orieken/saturday-atlas's `test` script, alongside the other filtered package test invocations already in that step.
- build-and-test job: new step 'Test saturday-atlas page' runs @orieken/saturday-atlas's `test:page` Playwright suite.
- build-and-test job: new step 'Scan ye-olde-magic-shop with Saturday Atlas' runs the atlas CLI's scan command against apps/ye-olde-magic-shop with no --fail-on flag, writing packages/saturday-atlas/atlas.html and atlas.json.
- build-and-test job: new step 'Upload Saturday Atlas artifact' uses actions/upload-artifact (pinned to a commit SHA) to publish those two files as a build artifact named saturday-atlas-ye-olde-magic-shop.
- Workflow-level `permissions: contents: read` block added to packages.yml (none existed before).

## Named Refactoring Log

- **Remove Dead Code** on `.github/workflows/packages.yml build-and-test job, actions/checkout step` — Dropped a stray trailing-whitespace-only blank line left after the actions/checkout step while editing the adjacent lines; no behavior change.

## Self-Review Checklist

- [x] Every new step has an intention-revealing name
- [x] No function exceeds 30 LOC — N/A — CI YAML, not source code; no functions introduced
- [x] Cyclomatic complexity < 7 on all new functions — N/A — no functions introduced
- [x] No primitive obsession — N/A — YAML config, no domain value objects involved
- [x] No feature envy — N/A — no classes involved
- [x] No magic numbers or strings — The upload-artifact SHA carries its version as a trailing `# v7.0.2` comment, matching playwright-update.yml's existing convention
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — N/A — no application source code touched, confirmed by architect's Layer Boundary Checks as NOT_APPLICABLE

## Simple Design Verification

- [x] Passes all tests — Ran `pnpm --filter @orieken/saturday-atlas run test` (69 tests, 6 files, all pass) and `run test:page` (11 Playwright tests, all pass) locally after `pnpm install --frozen-lockfile`; also ran the new scan command directly and confirmed exit code 0 and both atlas.html/atlas.json written with real content (34 nodes, 28 edges, 35 findings)
- [x] Reveals intention — Step names describe what each does: 'Install Playwright browsers', 'Test saturday-atlas page', 'Scan ye-olde-magic-shop with Saturday Atlas', 'Upload Saturday Atlas artifact'
- [x] No duplication — saturday-atlas's `run test` line follows the exact `pnpm --filter <pkg> run test` shape already repeated 11 times in the same step for other packages — not new duplication, just conforming to the existing pattern
- [x] Fewest elements — 4 new steps plus one new line in an existing step plus one workflow-level permissions block — nothing beyond what the 8 Developer Tasks in analysis.md required

## Key Decisions

- Invoke the atlas scan as `pnpm --filter @orieken/saturday-atlas run atlas scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json` — WITHOUT the `--` separator that analysis.md's Developer Task 4 and Edge Case Risk #2 both specified.: Reproduced locally with pnpm 10.12.1 (this repo's pinned package manager): running the command WITH the `--` separator causes pnpm to forward a literal `--` token into the script's argv (visible in the printed command: `node dist/cli.js -- scan ...`). Node's `util.parseArgs` treats a bare `--` as a stop-parsing marker, which pushed `--out`/`--json` into positionals instead of options — atlas.json was silently never written (the exact silent-failure analysis.md's edge case worried about, just triggered the opposite way). Running the identical command WITHOUT `--` forwards args to the script correctly (pnpm 10.x passes any non-pnpm-flag argument straight through); verified atlas.json was written and is valid JSON with 34 nodes / 28 edges / 35 findings. This is a correction to analysis.md's assumption about this pnpm version's `--` forwarding behavior, not a disagreement with its intent.
- Added saturday-atlas's `test` script as a new line inside the existing 'Test Packages' step rather than a separate step.: analysis.md Developer Task 2 explicitly allows either; the existing step already lists 11 other packages' `run test` invocations in the same shape, so appending keeps the established per-package-line convention instead of introducing a one-off step for just this package's unit tests.
- Pinned actions/upload-artifact to v7.0.2 (`cf430e030ddbb5b0abf93d22962f4752f3646cd9`).: Resolved via `git ls-remote --tags https://github.com/actions/upload-artifact.git` to get the actual commit SHA for the latest stable tag, matching playwright-update.yml's existing pinned-SHA-plus-version-comment convention rather than guessing a SHA.

## Deviations from Analysis

- Developer Task 4 / Edge Case Risk #2 (analysis.md): use `pnpm --filter @orieken/saturday-atlas run atlas -- scan ... --out atlas.html --json atlas.json` with a `--` separator before the CLI arguments.: Measured and reproduced locally that the `--` separator causes pnpm to forward a literal `--` into the underlying script's argv, which Node's parseArgs treats as a positional-only marker — breaking `--out`/`--json` option parsing and silently dropping atlas.json. Omitting `--` was verified to work correctly with this repo's pinned pnpm version (10.12.1): the scan step as written runs in CI exactly as tested locally. See keyDecisions for the full reproduction.

## Dependencies Added

None

## Notes for QA

- Ran `pnpm --filter @orieken/saturday-atlas run test` locally: 6 files, 69 tests, all pass, ~99% line coverage.
- Ran `pnpm --filter @orieken/saturday-atlas run test:page` locally: 11 Playwright tests, all pass (chromium already installed in this environment; CI will need the new 'Install Playwright browsers' step since runners start with no browser).
- Ran the scan command exactly as written in the new workflow step and confirmed exit code 0, and both packages/saturday-atlas/atlas.html and atlas.json written with real content (34 nodes, 28 edges, 35 findings, 0 pointing back up).
- Please re-verify the scan command's exact syntax (no `--` separator) against analysis.md's Edge Case Risk #2 — I deviated from that risk's stated mitigation because it was empirically wrong for this pnpm version; see keyDecisions/deviations for the reproduction. Flag me if your own verification disagrees.
- I did not add any test or source file — this slice only touches CI config, which analysis.md assigned to Developer Tasks.

## Notes for DevOps

- actions/upload-artifact does not consume any GITHUB_TOKEN permission scope — it uploads via the Actions service directly, not through the GitHub API `contents`/`actions` scopes governed by the `permissions:` block. `contents: read` (added for checkout) is unaffected either way; please still confirm this against the pinned v7.0.2 release notes per your own DevOps Task 1.
- No `retention-days` was set on the new upload-artifact step (defaults to the repo/org setting) — DevOps Task 2 asks for an explicit bounded value; left for your stage since analysis.md scoped that decision to DevOps, not Developer.
- This change is held at Approval Gate #7 ('Wiring a New Fitness Function' / 'add to CI') per architecture-notes.md and analysis.md's Definition of Done — human approval ('approve fitness function' or 'add to CI') must be recorded before merge.
- The three pre-existing `uses:` steps (actions/checkout@v4, pnpm/action-setup@v3, actions/setup-node@v4) remain on floating tags — intentionally out of scope per analysis.md, not an oversight.
- publish job (lines ~75 onward) is byte-for-byte unchanged; saturday-atlas appears in neither its Build Packages nor Publish Packages blocks — confirmed via `git diff`.
