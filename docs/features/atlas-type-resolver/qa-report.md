---
feature: "atlas-type-resolver"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/tests/scanner.test.ts", "packages/saturday-atlas/tests/cli.test.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# QA Report: atlas-type-resolver

## Test Files Created

None

## Test Files Modified

- packages/saturday-atlas/tests/scanner.test.ts
- packages/saturday-atlas/tests/cli.test.ts

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 22/22
- Total new tests: 18
- Statement coverage, lowest unit: **96.0%** (`packages/saturday-atlas/src/scan/dependencies.ts`)
  - `packages/saturday-atlas (overall)`: 99.0%
  - `packages/saturday-atlas/src/domain`: 100.0%
  - `packages/saturday-atlas/src/report`: 100.0%
  - `packages/saturday-atlas/src/scan`: 98.7%
  - `packages/saturday-atlas/src/scan/dependencies.ts`: 96.0%

## Test Results

- Passed: 68
- Failed: 0
- Skipped: 0

## Accessibility Check

None

## Bugs Found

None

## Known Gaps

- Judge a dependency between two classes in one layer other than Flow as verdict `sideways`.: Verified at the verdict-logic unit level (rules.test.ts's judgeDirection table, e.g. element->filter) and at the scanner level for page->page. No fixture case exercises a non-Flow, non-page same-layer pair (e.g. two Partials or two Elements referencing each other) end-to-end through the resolver; the verdict rule itself is fully covered, the resolver path for that specific layer combination is not.
- ClassIndex.kindOf()'s inheritance walk for custom (non-framework) intermediate base classes: Developer's own noted deviation: if two custom (non-BasePage/BaseSite/etc.) intermediate base classes shared a name, kindOf's layer classification walks by bare name, not checker-resolved symbol, and could pick the wrong one. No acceptance criterion exercises this scenario, so no test was added for it; flagging for awareness since the same-name-collision resolver fix did not extend to this one lookup.

## Notes for Tech Writer

- README.md should document the validated --fail-on/exit-code contract: exit 0 (clean or no matching severity), exit 1 (a finding at or above --fail-on's severity), exit 2 (missing directory or an unrecognized --fail-on value, both with a usage message).
- README.md should state resolution now goes through the ts.Program TypeChecker (symbol/declaration resolution), not bare identifier-name matching, so same-named classes in different files, aliased imports, and barrel re-exports all resolve correctly.
- Measured performance: scanning apps/ye-olde-magic-shop took ~0.28-0.30s wall clock across repeated runs, against the 5-second budget in the spec — safe to cite as a concrete number if the README wants one.
- The smell table is now complete against the fixture: fixtures/tangled-suite exercises all nine smells (wrong-direction, sideways, cycle, test-bypasses-model, raw-locator-in-page, assertion-in-model, hard-wait, unused-page, god-page), each verified by tests/scanner.test.ts's table-driven smell-table test.
