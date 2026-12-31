# Context Manifest: atlas-type-resolver

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `features/saturday-atlas.md` — Full parent spec this slice is cut from (sha256 verified 14c75ec5...8774, unchanged since the claim was written). The Domain Language, layer table, dependency-colour table, smell table and Trust Boundaries sections the analyst needs live only here. The SPEC_CHANGED staleness that triggered this re-run came from an edit to the claim file's own 'Re-run' note (two pre-ship infra failures: Docker not running, then a Chrome crash), not from a change to this file or the request.
- `packages/saturday-atlas/src/scan/program.ts` — Builds one ts.Program/TypeChecker over exactly the scanned file list via a custom CompilerHost (no tsconfig, no node_modules, noLib). This is the Resolution criteria's actual mechanism — the analyst must confirm this core deliverable already exists rather than re-scope it as undone.
- `packages/saturday-atlas/src/scan/source-files.ts` — SourceFile carries its own parsed ts.SourceFile (ast), which program.ts's CompilerHost serves directly to ts.createProgram. Confirms the in-memory/no-real-path convention any Program-based rework had to preserve, and owns the symlink-escape rule.
- `packages/saturday-atlas/src/scan/class-index.ts` — resolve(node) now reads the checker's symbol at that location, follows getAliasedSymbol for an aliased import, and keys nodes by file+name instead of name alone — the exact fix for the same-name-collision and aliased-import Resolution criteria.
- `packages/saturday-atlas/src/scan/dependencies.ts` — Edge-building (classEdges, testEdges, getPage lookups) now resolves through the checker-backed index.resolve, not by text — needed to confirm the barrel-re-export and getPage-through-site-registry Resolution criteria are covered.
- `packages/saturday-atlas/src/scan/scanner.ts` — buildAtlas calls buildProgram(files) first and threads the checker into ClassIndex — the orchestration wiring. Also reports per-file syntax errors by path only, relevant to the Edge Cases and Failure Modes criteria.
- `packages/saturday-atlas/src/cli.ts` — Validates --fail-on against the known severities and the scanned directory's existence, returning exit 2 with no file written for each — the Command-line acceptance criteria the analyst must verify against the claim's exact wording.
- `packages/saturday-atlas/src/domain/model.ts` — Defines AtlasNode/RawEdge/NodeKind and the CORE_CLASS_KIND/BASE_CLASS_KIND maps every other pinned file depends on; unchanged in this pass but still the type vocabulary needed to read the rest.
- `packages/saturday-atlas/tests/scanner.test.ts` — Carries the test evidence for the Resolution criteria (same name in two files, aliased import, barrel re-export, getPage through registered name) and exercises the kingdom-wiki god-page fixture — the primary place to check whether each AC bullet already has coverage.
- `packages/saturday-atlas/fixtures/tangled-suite/lib/site/kingdom-wiki.page.ts` — New fixture for the Smells criterion: a BasePage with more public members than the god-page limit allows. Confirms the god-page fixture case the claim asks for already exists.

## Token Budget

- **Status**: OK — ~12619 tokens, 10.5% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `features/saturday-atlas.md` | 12274 | 3068 |
| `packages/saturday-atlas/src/scan/program.ts` | 2679 | 669 |
| `packages/saturday-atlas/src/scan/source-files.ts` | 2274 | 568 |
| `packages/saturday-atlas/src/scan/class-index.ts` | 5719 | 1429 |
| `packages/saturday-atlas/src/scan/dependencies.ts` | 7510 | 1877 |
| `packages/saturday-atlas/src/scan/scanner.ts` | 3598 | 899 |
| `packages/saturday-atlas/src/cli.ts` | 2218 | 554 |
| `packages/saturday-atlas/src/domain/model.ts` | 2036 | 509 |
| `packages/saturday-atlas/tests/scanner.test.ts` | 10645 | 2661 |
| `packages/saturday-atlas/fixtures/tangled-suite/lib/site/kingdom-wiki.page.ts` | 1543 | 385 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `shared/knowledge/, .claude/knowledge/, docs/adrs/ — none of these directories exist in this repo; no KI or ADR corpus to search.`
- `docs/features/*/analysis.md Owning-Context grep (case-insensitive, both frontmatter spellings) — the only match is docs/features/atlas-type-resolver/analysis.md itself, this feature's own already-persisted record from the prior pipeline pass, not a distinct prior delivery. No prior deliveries found in this bounded context. No retrospective.md exists yet for this feature (pipeline has not reached that stage).`
- `DOMAIN_DICTIONARY.md — verified Section 8 ('Product Domain: Saturday Atlas (Site Model Graph)') already registers Site Model, Layer, Dependency/Edge, Verdict, Smell, Finding and Atlas; satisfies the bounded-context mapping step without pinning the whole file, since features/saturday-atlas.md (already pinned) is the primary term source.`
- `packages/saturday-atlas/src/domain/rules.ts — unchanged in this diff pass; already confirmed to implement the slice's Verdicts and Smells logic, god-page included.`
- `packages/saturday-atlas/src/report/template.ts, src/report/render.ts — unchanged in this diff pass; already confirmed that template.ts's finding-rendering satisfies the Page AC ('no source line except the line each finding quotes').`
- `packages/saturday-atlas/tests/cli.test.ts, tests/program.test.ts, tests/source-files.test.ts — unit-level coverage of files already pinned (cli.ts, program.ts, source-files.ts); scanner.test.ts carries the integration-level AC evidence that matters for the task breakdown.`
- `packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-a.element.ts, badge-b.element.ts, elements/index.ts, flows/login.flow.ts, legacy-promo.page.ts, shop.site.ts — other fixtures supporting the same-name-collision and barrel-re-export resolution cases; kingdom-wiki.page.ts was pinned as the representative new fixture.`
- `packages/saturday-atlas/src/scan/text-smells.ts — modified but still regex/pattern-based smell detection, unrelated to class-reference resolution.`
- `packages/saturday-atlas/README.md — doc-only diff; tech-writer's concern, not analyst's.`
- `intake/atlas-page-test.md, intake/atlas-ci.md — slices 2 and 3 of the same parent spec, explicitly Out of Scope in this claim.`
- `apps/ye-olde-magic-shop — only needed at QA/developer time to measure the claim's '<5s scan time' NFR, not to write the analysis.`
- `docs/features/atlas-type-resolver/* (architecture-notes.md, implementation-notes.md, code-review-report.md, security-report.md, qa-report.md, tech-writer.md, performance-engineer.md, pre-ship-checks.md) — downstream-stage artifacts from the already-completed prior pass; outside the 10-file cap and not needed for the analyst to reaffirm its own prior analysis.`
- `No loom MCP graph server is registered in this session (ToolSearch for mcp__loom__* found nothing) — blastRadius is omitted rather than fabricated; pinning above was done by direct inspection and by cross-checking the prior context-manifest.md's file-level descriptions against current git status, not by a repo-graph query.`
