# Context Manifest: atlas-page-test

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `features/saturday-atlas.md` — Full parent spec (sha256 verified 14c75ec5...8774, unchanged). The Page acceptance criteria, Test Approach bullet list, Dependency-colour table, and Trust Boundaries section this slice's test is built against live only here.
- `docs/features/atlas-type-resolver/analysis.md` — Prior delivery in the same bounded context (Saturday Atlas). Its own analysis explicitly deferred 'the Playwright test of the generated HTML page (atlas-page-test, slice 2 of 3)' to this run and already names the Test Automation Context Crossing (Saturday's BaseSite/BaseFlow/BasePage conventions) the analyst must reconcile against — no retrospective.md exists yet for that slice to pull lessons from.
- `packages/saturday-atlas/src/report/template.ts` — The actual page under test: every DOM hook the Playwright test needs (#problems checkbox, .edge.good/.sideways/.wrong, .node, .dim, .finding, click/keydown handlers, prefers-reduced-motion CSS) lives only here. Confirms the page already implements every Page AC bullet (click-to-dim, Problems-only, reduced motion, finding selection) — this slice is a test to write, not new page behavior.
- `packages/saturday-atlas/src/report/render.ts` — Shows how the Atlas JSON is escaped (`<` to `\u003c`) and embedded into the page's inline <script> — the mechanism behind the '<script> selector shows as text, runs no script' and 'zero network requests' Page criteria.
- `packages/saturday-atlas/src/domain/model.ts` — Defines the Atlas/AtlasNode/AtlasEdge/Finding shapes the rendered page consumes — needed to know what a 'red edge', 'green edge' and 'finding' correspond to in the DOM the test asserts against.
- `packages/saturday-atlas/src/cli.ts` — The `scan <dir> --out atlas.html` command the test harness must invoke to generate the fixture's HTML file before Playwright opens it — needed to know the exact invocation and exit-code contract.
- `packages/saturday-atlas/package.json` — Current scripts (build/clean/test/atlas/demo:media) and devDependencies confirm Playwright is already installed but no playwright.config.ts or `test:page` script exists yet — both are new deliverables of this slice, not already-done work.
- `packages/saturday-playwright-leaflet/playwright.config.ts` — Closest existing precedent in this monorepo for a Playwright config testing a framework-tooling package's own fixture page directly (plain Playwright, not the Site-Centric BasePage pattern) — relevant because saturday-atlas's generated HTML is tooling output, not a Saturday application under test.
- `packages/saturday-playwright-leaflet/tests/fixture.spec.ts` — Precedent for this package family's plain-Playwright spec style and its test-repair-contract.md comment convention ('every assertion targets a literal, known value... change that value and the matching test here must fail') — the pattern the new test:page spec should match.
- `packages/saturday-atlas/vitest.config.ts` — Existing test-runner config (vitest + coverage) that the new `test:page` script and any playwright.config.ts must coexist with, not collide with or be picked up by.

## Token Budget

- **Status**: OK — ~16748 tokens, 14.0% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `features/saturday-atlas.md` | 12274 | 3068 |
| `docs/features/atlas-type-resolver/analysis.md` | 16623 | 4155 |
| `packages/saturday-atlas/src/report/template.ts` | 25536 | 6384 |
| `packages/saturday-atlas/src/report/render.ts` | 501 | 125 |
| `packages/saturday-atlas/src/domain/model.ts` | 2036 | 509 |
| `packages/saturday-atlas/src/cli.ts` | 2218 | 554 |
| `packages/saturday-atlas/package.json` | 1055 | 263 |
| `packages/saturday-playwright-leaflet/playwright.config.ts` | 1423 | 355 |
| `packages/saturday-playwright-leaflet/tests/fixture.spec.ts` | 5008 | 1252 |
| `packages/saturday-atlas/vitest.config.ts` | 334 | 83 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `shared/knowledge/, .claude/knowledge/, docs/adrs/ — none of these directories exist in this repo; no KI or ADR corpus to search.`
- `DOMAIN_DICTIONARY.md — re-verified Section 8 ('Product Domain: Saturday Atlas (Site Model Graph)') already registers Site Model, Layer, Dependency/Edge, Verdict, Smell, Finding and Atlas; satisfies the bounded-context mapping step without pinning the whole file.`
- `packages/saturday-atlas/src/domain/rules.ts, src/scan/program.ts, src/scan/class-index.ts, src/scan/dependencies.ts, src/scan/scanner.ts, src/scan/source-files.ts, src/scan/text-smells.ts — resolution and smell-detection internals, settled and tested in the already-delivered atlas-type-resolver slice; irrelevant to testing the already-rendered page's HTML/JS behavior.`
- `packages/saturday-atlas/tests/cli.test.ts, tests/program.test.ts, tests/rules.test.ts, tests/scanner.test.ts, tests/source-files.test.ts, tests/render.test.ts — existing Vitest unit coverage of scanning/rendering internals; this slice adds a new Playwright-level test, not more unit coverage.`
- `packages/saturday-atlas/fixtures/tangled-suite/** — the scan input fixture. The parent spec's prototype-results table plus the kingdom-wiki.page.ts god-page fixture added in atlas-type-resolver already confirm it holds at least one case of every smell; the Playwright test treats this directory as an opaque input to `scan`, not something to read class-by-class.`
- `packages/saturday-playwright-leaflet/fixtures/serve.mjs — precedent for serving a fixture that references external assets over an HTTP webServer. saturday-atlas's generated HTML is fully self-contained (inline data, inline script, inline CSS, no external assets), so it can be opened directly via a file:// URL with no server — this pattern is not needed here.`
- `apps/ye-olde-magic-shop/playwright.config.ts and its tests/*.spec.ts — a Site-Centric Saturday application suite under test, a different kind of target than testing the atlas tool's own generated tooling page; not a fitting precedent the way saturday-playwright-leaflet is.`
- `docs/features/atlas-type-resolver/architecture-notes.md, implementation-notes.md, code-review-report.md, security-report.md, qa-report.md, tech-writer.md, performance-engineer.md, pre-ship-checks.md, context-manifest.md, route.md — downstream-stage artifacts from the already-completed prior slice; analysis.md alone carries the relevant deferred-scope and Context-Crossing notes needed here.`
- `intake/atlas-ci.md — slice 3 of the same parent spec, explicitly listed as Out of Scope in this claim.`
- `No loom MCP graph server is registered in this session (no mcp__loom__* tools available) — blastRadius is omitted rather than fabricated; pinning above was done by direct inspection and by cross-checking the prior slice's context-manifest.md against current git status.`
