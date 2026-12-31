---
feature: "atlas-ci"
bounded_context: ""
domain_terms: ["Site model", "Atlas", "Finding"]
files_touched: [".github/workflows/packages.yml"]
issue_refs: ["atlas-ci"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-ci

## Overall Status

**APPROVED**

## Design Narrative

The diff adds five CI steps to build-and-test (Playwright browser install, a saturday-atlas test line, test:page, an atlas scan of ye-olde-magic-shop with no --fail-on, and a SHA-pinned upload-artifact step) plus a workflow-level permissions: contents: read block, all following the job's existing pnpm --filter per-package pattern exactly. No new abstraction, package, or layer boundary is introduced, and the publish job is left byte-for-byte unchanged so saturday-atlas stays out of it. Behaviour change: yes — CI now runs additional test suites and produces a new build artifact that did not exist before.

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 5/5
- **Craft** 5/5

## Security Surface

- Workflow-level permissions: contents: read added where none existed before, narrowing default GITHUB_TOKEN scope — consistent with iac-conventions.md.
- New actions/upload-artifact uses: step is pinned to a full 40-char commit SHA with a version comment, verified against upstream tag v7.0.2 via git ls-remote.
- New steps run only in build-and-test (which triggers on pull_request from forks) but consume no secrets, so no new exposure is added to fork-triggered runs; publish (which holds NODE_AUTH_TOKEN) is untouched and still gated to push-to-main only.

## Performance Surface

- No pagination/N+1/caching concerns — this is CI workflow config, not application code.

## Test Design Review

- This diff adds or modifies no test files — it only changes .github/workflows/packages.yml. There is nothing to judge for test-evidence quality; the developer's own implementation-notes.md states the same ("I did not add any test or source file").

## Verification of Developer Self-Review

- Developer's Self-Review Checklist and Simple Design Verification were checked against the actual diff line by line — every claim holds: step names are intention-revealing, the saturday-atlas `run test` line matches the 11 existing per-package lines in the same step (no new duplication), the SHA pin carries a `# v7.0.2` comment, and the N/A markers for LOC/complexity/primitive-obsession/feature-envy/dependency-direction are accurate since no application source or functions were touched.
- The 'Passes all tests' claim was spot-checked independently in this review: re-ran the atlas scan command exactly as written in the new step and confirmed exit code 0 with both atlas.html and atlas.json written — matches the developer's reported 34 nodes / 28 edges / 35 findings count.

## Feedback for the Developer

### 1. Add if: always() (non-blocking, architect-flagged open question) (non-blocking)
- **File**: `.github/workflows/packages.yml`
- **Smell**: The atlas scan and upload-artifact steps have no if: always(), so a failure in an earlier step (dependency install, build, or an earlier package's test) skips them and silently drops the atlas artifact for that run, with no acceptance criterion requiring otherwise.
- **Instruction**: Leave as-is for this slice per architecture-notes.md's explicit judgment call (fail-fast is architecturally acceptable); revisit only if debugging red builds later turns out to need the artifact. Not required for approval.
