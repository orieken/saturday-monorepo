---
feature: "atlas-suite-files"
bounded_context: ""
domain_terms: ["Base class", "Layer", "mapped", "Instance export", "Unmapped node"]
files_touched: []
issue_refs: [".claude/factory/claims/atlas-suite-files.md (intake 1)"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-suite-files

## Overall Status

**APPROVED**

## Design Narrative

ClassExclusions is now a dedicated collaborator that resolves every declared class's layer once, then marks test-file and base-class exclusions, querying isRanked so only classes resolved to a real layer count toward the 2+ same-layer-subclass rule; ClassIndex delegates to it and only builds AtlasNodes for survivors. The extraction brings ClassIndex back to exactly 100 lines, at the Sandi Metz ceiling rather than over it. Behaviour change: yes — the unmapped-sibling bucketing bug (two classes matching no layer rule no longer falsely exclude their base) is a genuine fix, not a pure refactor.

## Design Score

- **Clarity** 4/5
- **Cohesion** 4/5
- **Coupling** 4/5
- **Craft** 4/5

## Security Surface

None

## Performance Surface

None

## Test Design Review

- tests/class-index.test.ts 'does not exclude a mapped base class whose only two subclasses are both unmapped' (new this iteration) — YES: asserts the mapped base class keeps its node and neither unmapped sibling gets an extends label; would fail under the prior code, where both siblings shared the 'unmapped' bucket key and wrongly excluded the base.
- All other class-index.test.ts, rules.test.ts, scanner.test.ts, program.test.ts, source-files.test.ts cases carried over unchanged from the prior review iteration — already judged YES there (each asserts a concrete node/id/edge/extension outcome that would flip if the behavior broke) and unaffected by this iteration's changes, which touched only class-index.ts and class-index.test.ts.

## Verification of Developer Self-Review

- Developer's claim that ClassIndex sits at exactly 100 lines (116-215) is verified by direct line count of the current file.
- Developer's claim that the fix is a single added guard (!isRanked(layer)) inside hasTwoSameLayerSubclasses is verified at class-index.ts:108.
- Developer's claim of 348/348 passing tests (8 in class-index.test.ts) is verified by running the suite: 24 files, 348 tests, all passed.

## Feedback for the Developer

None
