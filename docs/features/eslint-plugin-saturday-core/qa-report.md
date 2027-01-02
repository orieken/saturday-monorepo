---
feature: "eslint-plugin-saturday-core"
bounded_context: ""
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call", "Suppression"]
files_touched: ["packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts", "packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts", "packages/eslint-plugin-saturday/src/rules/shared/driver-call.test.ts", "packages/eslint-plugin-saturday/src/settings/layers.test.ts"]
issue_refs: ["eslint-plugin-saturday-core"]
linked_adrs: []
linked_kis: []
---

# QA Report: eslint-plugin-saturday-core

## Test Files Created

None

## Test Files Modified

- packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts
- packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts
- packages/eslint-plugin-saturday/src/rules/shared/driver-call.test.ts
- packages/eslint-plugin-saturday/src/settings/layers.test.ts

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 14/16
- Statement coverage, lowest unit: **95.7%** (`packages/eslint-plugin-saturday/src/rules`)
  - `packages/eslint-plugin-saturday (overall)`: 98.1%
  - `packages/eslint-plugin-saturday/src/rules`: 95.7%

## Test Results

- Passed: 49
- Failed: 0
- Skipped: 0

## Accessibility Check

None

## Bugs Found

None

## Known Gaps

- The package declares peerDependencies.eslint "^9.24.0 || ^10.0.0" and is developed/tested against eslint 9.39.5 (magic-shop-playwright-lint's version).: peerDependencies.eslint matches exactly. devDependencies.eslint is pinned to 9.39.1, not the literal 9.39.5 in the spec — a deliberate developer deviation (implementation-notes.md) because magic-shop-playwright-lint does not exist in this worktree yet to verify against, and pinning 9.39.5 unverified risked resolving a second eslint 9.x version in the lockfile. Verified only one eslint 9.x version (9.39.1) is resolved in pnpm-lock.yaml, so the underlying intent ("one eslint version across the monorepo") holds; the literal version string does not. No test asserts the exact string. Needs human/architect confirmation once magic-shop-playwright-lint's actual pin is known.
- The package README covers install, all four presets, the layer settings, and one section each for test-bypasses-model and assertion-in-model; states the demo tape waits for slice 1b.: Not a QA defect — README.md does not exist yet because document-feature runs in the tech-writer stage, which follows QA in this pipeline. meta.docs.url in rule-creator.ts already anchors each rule's URL at '#test-bypasses-model' and '#assertion-in-model' against packages/eslint-plugin-saturday/README.md, so tech-writer must use exactly those header anchors.

## Notes for Tech Writer

- meta.docs.url anchors are '#test-bypasses-model' and '#assertion-in-model' (from README_BASE_URL in src/rules/shared/rule-creator.ts) — the README's section headers for each rule must produce exactly those anchors.
- Layer precedence to document explicitly: ignore > test > model > other (ignore exempts a path that would otherwise match test or model; test wins over model on overlap) — see src/settings/layers.ts's resolveLayer doc comment.
- Document the devDependencies.eslint discrepancy (pinned 9.39.1, spec named 9.39.5) if it surfaces in install instructions — see knownGaps.
- Once the README exists, consider a follow-up fitness-function test asserting every rule-registry key has a matching '#<rule-id>' anchor in README.md (architecture-notes.md flagged this, deferred because README didn't exist at developer/QA time).
