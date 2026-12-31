# Context Manifest: atlas-presets

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `packages/saturday-atlas/src/domain/model.ts` — Defines NodeKind, LAYER_RANK, BASE_CLASS_KIND and CORE_CLASS_KIND — the layer taxonomy the spec extends with an 'unmapped' kind. Layer ranks themselves don't change (spec keeps test 6..element/filter 1); analyst must scope exactly what's added here vs. held fixed.
- `packages/saturday-atlas/src/scan/class-index.ts` — ClassIndex.kindOf()/addModelNode() is the single place a class's layer is decided today via hardcoded BASE_CLASS_KIND/CORE_CLASS_KIND lookup. It becomes config-driven (layers → preset → default test paths, first match wins) and addModelNode must stop silently skipping unmatched classes — they become 'unmapped' nodes instead.
- `packages/saturday-atlas/src/scan/scanner.ts` — buildAtlas()/scanDirectory() is the orchestration entry point where config loading, preset detection (and its one-line print), and the resulting layer map must be wired between class-index and the rest of the pipeline.
- `packages/saturday-atlas/src/scan/text-smells.ts` — rawLocatorFindings() and assertionFindings() currently scope to the page layer (or no layer check at all for assertions); AC requires adding the partial layer to both. testBypassFindings() currently fires unconditionally and must gate on the layer map placing at least one site/flow/page class.
- `packages/saturday-atlas/src/domain/rules.ts` — judgeDirection()/buildEdges() judge every edge using LAYER_RANK[kind]. An 'unmapped' node has no rank, so buildEdges must skip edges touching it (no verdict, no finding) instead of producing NaN comparisons or a bogus verdict — the main correctness risk in this feature.
- `packages/saturday-atlas/src/cli.ts` — main() owns argument parsing and exit codes. Needs a new 'init <dir>' subcommand (fails exit 2 if atlas.config.json exists), a --preset flag that overrides the config file, and exit 2 on schema/glob validation errors — following the exit-2 pattern already used for bad --fail-on and a missing directory.
- `packages/saturday-atlas/src/scan/dependencies.ts` — Holds the walk()/callNamed() AST-traversal helpers the playwright-fixtures preset's 'test.extend(...)' detection needs to reuse, and classEdges()/testEdges() currently only emit edges for classes already in index.nodes — that must now also cover unmapped nodes correctly.
- `packages/saturday-atlas/src/report/template.ts` — 445-line inline client script; only three regions matter — COLUMNS/RULE_LABEL (~L120-134), renderHeader (~L307-325, must show preset name and detection reason), and renderNode's detail panel (~L370-382, must show the 'No layer' column placement and which rule placed a node). Read only these ranges, not the full file.
- `packages/saturday-atlas/tests/scanner.test.ts` — Encodes the exact tangled-suite regression baseline (one of each smell; specific node/edge verdicts) that the 'saturday' preset must reproduce byte-for-byte per the NFR, and is the test idiom the two new preset fixtures' tests should follow.
- `packages/saturday-atlas/package.json` — Current dependency set is just 'typescript' — analyst needs this baseline to scope the NFR that, if a schema-validation library is added for atlas.config.json, the pnpm-lock.yaml diff must stay limited to this package's importer.

## Token Budget

- **Status**: OK — ~17526 tokens, 14.6% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `packages/saturday-atlas/src/domain/model.ts` | 2036 | 509 |
| `packages/saturday-atlas/src/scan/class-index.ts` | 5719 | 1429 |
| `packages/saturday-atlas/src/scan/scanner.ts` | 3598 | 899 |
| `packages/saturday-atlas/src/scan/text-smells.ts` | 5006 | 1251 |
| `packages/saturday-atlas/src/domain/rules.ts` | 6725 | 1681 |
| `packages/saturday-atlas/src/cli.ts` | 2218 | 554 |
| `packages/saturday-atlas/src/scan/dependencies.ts` | 7510 | 1877 |
| `packages/saturday-atlas/src/report/template.ts` | 25536 | 6384 |
| `packages/saturday-atlas/tests/scanner.test.ts` | 10645 | 2661 |
| `packages/saturday-atlas/package.json` | 1126 | 281 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `packages/saturday-atlas/src/report/render.ts — 11-line JSON-escaping wrapper; the actual rendering changes (header, columns, detail panel) are all in template.ts, not here.`
- `packages/saturday-atlas/src/scan/source-files.ts — SourceFile/path reading is stable and untouched; glob-matching for a layer rule's 'path' matcher is new logic layered on top, not a change to how files are read.`
- `packages/saturday-atlas/src/scan/program.ts — TypeScript Program/host construction is infrastructure plumbing the config/preset feature sits above; unaffected.`
- `packages/saturday-atlas/src/index.ts — public library export surface; the spec's new surface (config file, init, --preset) is CLI-only, not a new library export.`
- `packages/saturday-atlas/tests/rules.test.ts, tests/page.spec.ts, tests/render.test.ts, tests/source-files.test.ts, tests/program.test.ts — existing unit tests for layers this feature doesn't change (cycle/unused-page/god-page rules, Playwright page smoke test, HTML rendering, file reading, Program construction); qa-engineer's concern at implementation time, not analyst's design input.`
- `packages/saturday-atlas/README.md, docs/atlas-demo.gif, docs/atlas-demo.mp4, scripts/make-demo-media.sh, scripts/record-demo.mjs — demo media and docs; tech-writer's concern after delivery.`
- `pnpm-lock.yaml — only relevant if/when a schema-validation dependency is actually added; the current saturday-atlas importer block already shows 'typescript' as the only dependency, which package.json also shows.`
- `packages/saturday-core/** — BaseSite/BasePage/etc. are referenced by name only via the string-keyed BASE_CLASS_KIND map; the saturday preset's behavior is unchanged per spec, so saturday-core itself is a different bounded context and isn't touched.`
- `features/saturday-atlas-presets.md — already pinned by digest in the intake claim (verified matching sha256 this session); analyst reads it directly per the spec-writer gate rather than through this manifest.`
