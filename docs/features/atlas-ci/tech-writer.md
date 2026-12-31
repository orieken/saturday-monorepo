---
feature: "atlas-ci"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site model", "Atlas", "Finding"]
files_touched: ["packages/saturday-atlas/README.md"]
issue_refs: ["atlas-ci"]
linked_adrs: []
linked_kis: []
---

# Documentation Report: atlas-ci

## Status

PASS

## Summary

Added a "Continuous integration" section to `packages/saturday-atlas/README.md` documenting the
new CI behavior: `build-and-test` runs `test` and `test:page` on every push to main and every
pull request, installs the bundled browser with `--with-deps` (and why that differs from the
local prerequisite already documented above it), and uploads a `saturday-atlas-ye-olde-magic-shop`
artifact (`atlas.html` and `atlas.json`) with no `--fail-on` flag, so findings surface for review
without failing the build. No other documentation in the repository references this package's CI
status, so no other file needed a change.

## Documentation Updated

- `packages/saturday-atlas/README.md` — new "Continuous integration" section, placed directly
  after the existing "Testing the generated page" section, covering: when the suites run, the
  `--with-deps` CI install step and the reason it differs from the local `playwright install
  chromium` prerequisite, the uploaded artifact's name and contents, the absence of `--fail-on`
  on the scan step, and a note that the package is not yet published to npm (so it is correctly
  absent from the workflow's publish job).

## Changelog Entry

None. No `CHANGELOG.md` exists at the repository root or inside `packages/saturday-atlas/` —
confirmed by direct file search before writing this report. Adding one would introduce a new
documentation convention this feature wasn't scoped to establish; flagged under Known Issues /
Follow-ups below for a human to decide, rather than invented here.

## Architecture Decision Records

None. architecture-notes.md recorded no decision requiring an ADR — every structural note in
that artifact is either "no new package/base class/layer boundary" or a fitness function tied
to code-reviewer's manual check, not a decision needing a permanent record of its own.

## Code-Level Docs

None. This slice touches no application source file — only `.github/workflows/packages.yml`
(CI config, not a doc target for this checklist) and now `packages/saturday-atlas/README.md`.
No module, function, or exported-type docstring applies.

## Acceptance Criteria Documentation Coverage

- [x] `test` and `test:page` run in CI on every push/PR — documented in the new "Continuous
  integration" section's first paragraph.
- [x] Scan + artifact upload happen without `--fail-on` — documented, naming the artifact and
  stating findings don't fail the build.
- [x] `@orieken/saturday-atlas` absent from the publish job — documented with the reason (not
  yet published to npm).
- [x] SHA-pinning and the `permissions:` block are CI-config facts, not package-usage facts for
  this README's audience; they are not restated here. They remain fully described in
  implementation-notes.md, architecture-notes.md, and security-report.md for the record this
  feature produces in `docs/features/atlas-ci/`.

## Notes for DevOps

- Per `CLAUDE.md`'s Documentation Persistence Convention, this feature's full artifact set
  (analysis.md, architecture-notes.md, implementation-notes.md, code-review-report.md,
  security-report.md, qa-report.md, this file) is persisted to `docs/features/atlas-ci/` by the
  orchestrator after the pipeline completes — no action needed from this stage beyond what's
  already written.
- This change is still held at Approval Gate #7 ('Wiring a New Fitness Function' / 'add to CI');
  the documentation update does not change that gate or its reset condition.

## Known Issues / Follow-ups

- No `CHANGELOG.md` exists anywhere in this repository today (root or package-level) — this
  feature did not create one, since doing so would establish a new convention outside this
  slice's scope. A human should decide whether to introduce one repo-wide rather than have one
  originate as a side effect of a CI-wiring change.
</br>
