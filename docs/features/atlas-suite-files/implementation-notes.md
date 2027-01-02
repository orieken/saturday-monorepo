---
feature: "atlas-suite-files"
bounded_context: ""
domain_terms: ["Base class", "Layer", "mapped"]
files_touched: ["packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/tests/class-index.test.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-suite-files

## Files Created

None

## Files Modified

- packages/saturday-atlas/src/scan/class-index.ts
- packages/saturday-atlas/tests/class-index.test.ts

## Files Deleted

None

## Interface Design

- class ClassExclusions (internal, not exported): constructor(declared: Map<ts.ClassDeclaration, DeclaredClass>, declaredByName: Map<string, DeclaredClass>, layerMap: LayerMap); readonly resolutions: Map<DeclaredClass, Resolution>; has(declared): boolean; excludedBaseNameOf(declared): string | undefined
- ClassIndex constructor now delegates layer resolution and exclusion bookkeeping to a ClassExclusions instance instead of holding that state itself

## Named Refactoring Log

- **Extract Class** on `packages/saturday-atlas/src/scan/class-index.ts — excluded map, resolveLayers/resolveLayer, markTestFileExclusions, markBaseClassExclusions, hasTwoSameLayerSubclasses, excludedBaseNameOf moved from ClassIndex into new ClassExclusions` — code-reviewer finding: ClassIndex's body was 145 lines, over the 100-line Sandi Metz class limit design-principles.md sets and the exact risk architecture-notes.md flagged in advance. ClassIndex now sits at exactly 100 lines (116-215) and delegates the exclusion concern to a dedicated collaborator.
- **Extract Function (guard clause)** on `packages/saturday-atlas/src/scan/class-index.ts — ClassExclusions.hasTwoSameLayerSubclasses` — code-reviewer finding: the per-layer bucket count did not exclude the 'unmapped' NodeKind, so two sibling classes that both fail to match any layer rule shared the bucket key 'unmapped' and satisfied the >=2 count check, wrongly excluding their base class even when that base class was itself mapped to a real layer. Added `!isRanked(layer)` to the skip condition so only classes resolved to an actual ranked layer can contribute to the same-layer count, matching DOMAIN_DICTIONARY.md's 'Base class' definition ('two or more mapped classes in one Layer').

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage)
- [x] No function exceeds 30 LOC
- [x] Cyclomatic complexity < 7 on all new functions
- [x] No primitive obsession — NodeKind/Resolution/DeclaredClass remain the existing typed vocabulary; no new primitives introduced.
- [x] No feature envy — ClassExclusions owns all the fields it reads (declared, declaredByName, layerMap, its own excluded map); ClassIndex only calls the two public methods (has, excludedBaseNameOf, resolutions) it needs.
- [x] No magic numbers or strings
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — class-index.ts (scan layer) still only imports from domain/model and config/layer-map, unchanged direction.

## Simple Design Verification

- [x] Passes all tests — 348/348 vitest tests pass, including the 8 in class-index.test.ts (7 prior + 1 new unmapped-sibling case).
- [x] Reveals intention — Renamed nothing; added ClassExclusions as a named collaborator whose name states its single responsibility, plus a comment on hasTwoSameLayerSubclasses stating why 'unmapped' is excluded from the count.
- [x] No duplication — No duplication introduced — the extraction moved code verbatim into a new home rather than copying it.
- [x] Fewest elements — One new class (ClassExclusions) was the minimum needed to bring ClassIndex under the 100-line limit without splitting the exclusion logic itself across multiple files.

## Key Decisions

- Extracted ClassExclusions as a plain (non-exported) collaborator class rather than a set of standalone functions.: The exclusion logic needs shared state across its steps (the excluded map populated by markTestFileExclusions and read by markBaseClassExclusions and excludedBaseNameOf, plus the resolutions map), which a class constructed once per ClassIndex instance expresses more clearly than threading several maps through free functions. Keeping it unexported matches the existing pattern of other file-private helpers in this module.
- Fixed the unmapped-layer bucketing bug inside hasTwoSameLayerSubclasses with a single added guard (!isRanked(layer)) rather than filtering the candidate list upstream.: isRanked already exists in domain/model.ts as the canonical way to distinguish a real layer from 'unmapped' (used by LAYER_RANK elsewhere); reusing it here is the smallest change that makes the count match the domain definition of 'Base class', and keeps the fix colocated with the exact line the review flagged.

## Deviations from Analysis

- architecture-notes.md's fitness function for the renderNode 'Extends' line ('vitest: packages/saturday-atlas/tests/render.test.ts cases with and without the field set'): render.test.ts runs under vitest's node environment and only asserts against the embedded JSON payload — it never executes the client-side script's renderNode() function, which only runs inside a real browser (exercised separately by the Playwright-driven tests/page.spec.ts). No test in render.test.ts currently exercises renderNode() at all, including the pre-existing, structurally identical `placedBy` line it sits next to. Adding real coverage for the client-side rendering branch would mean either switching render.test.ts to a jsdom environment and evaluating the embedded script, or adding a Playwright assertion to page.spec.ts — both are judgment calls beyond this review-response slice's scope. Flagging explicitly here rather than leaving it to be rediscovered, per the code-reviewer's finding; this was not previously recorded in implementation-notes.md's Deviations section because I cannot write to .claude/feature-workspace/ in this session.

## Dependencies Added

None

## Notes for QA

- New class-index.test.ts case 'does not exclude a mapped base class whose only two subclasses are both unmapped' covers the fixed bug: a base class matching a layer rule, with two subclasses matching no rule, must keep its own node.
- The render.test.ts gap for the renderNode() 'Extends'/'placedBy' branches (client-side script, never executed under vitest's node environment) is unresolved — see deviations. If QA has bandwidth, a Playwright case in tests/page.spec.ts selecting a node with `extends` set and asserting the panel text 'Extends: <name>' appears would close it for real, covering both the placedBy and extends lines in one pass.

## Notes for DevOps

None
