# Context Manifest: atlas-suite-files

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `features/saturday-atlas-other-frameworks.md` — Pinned spec, digest-verified (sha256 430e0c6623c2e6a5905c38f0f16752303fa589057bb648ecbb9fec7c0efbddd6 matches the intake order). Read only the 'Files and test paths' and 'Correctness fixes' sections under Acceptance Criteria — this slice's scope per the Slices table; the other three slices (driver profiles, non-class nodes, candidate pages) are later work.
- `packages/saturday-atlas/src/scan/source-files.ts` — Owns TEST_FILE_PATTERN and SKIPPED_DIRECTORIES and the .ts-only file walk. This is the exact code the 'Files and test paths' ACs change: .js/.mjs/.cjs support, new skip dirs (cypress/downloads, videos, screenshots, etc.), and the broader test-name pattern (.cy/.e2e plus step_definitions/, cypress/e2e/).
- `packages/saturday-atlas/src/scan/class-index.ts` — ClassIndex.addModelNode() currently gives every declared class a node regardless of which file declares it. This is where 'a base class gets no node' and 'a class declared in a test file is part of that file's test node, not a node of its own' must be implemented.
- `packages/saturday-atlas/src/scan/dependencies.ts` — classEdges()/testEdges() resolve identifiers via ClassIndex.resolve(). This is where an instance export ('export default new LoginPage()') must start resolving to the instance's class, and where edges between two test nodes are currently produced and need to stop being produced.
- `packages/saturday-atlas/src/scan/scanner.ts` — Orchestrates ClassIndex, test-node creation, and rawEdges assembly end to end. Grep-confirmed distance-1 exact importer of class-index.ts, dependencies.ts and source-files.ts (the loom graph MCP server is unavailable this session, so blastRadius is omitted from this manifest rather than asserted without it).
- `packages/saturday-atlas/src/domain/rules.ts` — buildEdges()/judgeDirection() is where 'to === test' is unconditionally judged 'wrong' — the mechanism behind the two World-class red edges in SS-FP-1. Suppressing test-to-test edges (no edge, no finding) is a change to this function's filtering, not only to its caller.
- `packages/saturday-atlas/src/domain/model.ts` — Defines NodeKind, AtlasNode and RawEdge. Any new exclusion path (base class, test-file-declared class) touches these shared types that class-index.ts, dependencies.ts and rules.ts all depend on.
- `packages/saturday-atlas/src/config/layer-map.ts` — LayerMap.resolve()'s fallback `isTestPath(subject.path) -> layer: 'test'` is the root cause of SS-FP-1: a class declared in a test file (e.g. ShopWorldImpl in features/support/world.ts) resolves to the 'test' layer today and gets its own class node, producing a self-referential red edge.
- `packages/saturday-atlas/src/config/detect.ts` — Grep-confirmed distance-1 exact importer of class-index.ts's collectDeclaredClasses()/extendsChainOf(). Preset auto-detection walks every declared class including ones in test files; it must keep working once those classes stop getting their own ClassIndex node.
- `docs/features/atlas-presets/analysis.md` — Prior delivery in the same Owning Context ('Saturday Atlas (Site Model Graph)' / 'Site Model Graph (Saturday Atlas)'). Checked all five atlas-* delivery directories (atlas-ai-review, atlas-ci, atlas-page-test, atlas-presets, atlas-type-resolver) for a paired retrospective.md to surface lessons from — none exists in any of them, so there is no retrospective content to carry forward; recorded here rather than omitted.

## Token Budget

- **Status**: OK — ~17821 tokens, 14.9% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `features/saturday-atlas-other-frameworks.md` | 10770 | 2692 |
| `packages/saturday-atlas/src/scan/source-files.ts` | 2274 | 568 |
| `packages/saturday-atlas/src/scan/class-index.ts` | 6994 | 1748 |
| `packages/saturday-atlas/src/scan/dependencies.ts` | 8909 | 2227 |
| `packages/saturday-atlas/src/scan/scanner.ts` | 6749 | 1687 |
| `packages/saturday-atlas/src/domain/rules.ts` | 7729 | 1932 |
| `packages/saturday-atlas/src/domain/model.ts` | 2086 | 521 |
| `packages/saturday-atlas/src/config/layer-map.ts` | 3623 | 905 |
| `packages/saturday-atlas/src/config/detect.ts` | 1778 | 444 |
| `docs/features/atlas-presets/analysis.md` | 20391 | 5097 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `packages/saturday-atlas/src/scan/text-smells.ts`
- `packages/saturday-atlas/src/config/presets.ts`
- `packages/saturday-atlas/src/config/schema.ts`
- `packages/saturday-atlas/src/cli.ts`
- `packages/saturday-atlas/src/scan/program.ts`
- `packages/saturday-atlas/benchmarks/wdio-getters/expected.json`
- `packages/saturday-atlas/benchmarks/saturday-structured/expected.json`
- `packages/saturday-atlas/tests/source-files.test.ts`
- `packages/saturday-atlas/tests/scanner.test.ts`
- `packages/saturday-atlas/tests/layer-map.test.ts`
- `packages/saturday-atlas/tests/detect.test.ts`
- `packages/saturday-atlas/fixtures/tangled-suite`
- `docs/features/atlas-ci/analysis.md`
- `docs/features/atlas-page-test/analysis.md`
- `docs/features/atlas-type-resolver/analysis.md`
- `docs/features/atlas-ai-review/analysis.md`
