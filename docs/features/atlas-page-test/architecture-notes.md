---
feature: "atlas-page-test"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Atlas", "Site Model", "Dependency", "Edge", "Verdict", "Smell", "Finding"]
files_touched: ["packages/saturday-atlas/playwright.config.ts", "packages/saturday-atlas/tests/page.spec.ts", "packages/saturday-atlas/tests/render.test.ts", "packages/saturday-atlas/fixtures/tangled-suite (developer picks one existing *.page.ts)"]
issue_refs: ["atlas-page-test"]
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-page-test

## Structural Decisions

### Scope playwright.config.ts to testDir: './tests', testMatch: '**/*.spec.ts' — the only way to add a Playwright Test suite into the same tests/ directory Vitest already owns without a collision.
- **Rationale**: vitest.config.ts:6 already restricts Vitest to include: ['tests/**/*.test.ts']. Playwright's default testMatch also matches *.test.ts, which would make it try (and fail) to load the existing Vitest files. An explicit testMatch partitions the directory by suffix (.test.ts vs .spec.ts) instead of requiring a new directory.
- **Trade-offs**:
  - Two test runners now share one directory distinguished only by filename suffix — a future contributor adding a '*.test.ts' file that happens to also need a browser would have to rename it, not just move it.
- **Fitness Function**: pnpm --filter @orieken/saturday-atlas run test (Vitest) and run test:page (Playwright) each load only their own files — verified by Run both commands from a clean install; either command erroring while trying to parse the other runner's test syntax fails the check.
### playwright.config.ts defines no webServer block and no baseURL; tests/page.spec.ts navigates to a file:// URL of the atlas HTML written to a temp file.
- **Rationale**: The generated Atlas page is fully self-contained (inlined CSS/JS/data — confirmed in src/report/render.ts and template.ts), and the acceptance criterion is literally to open it from disk. Standing up an HTTP server would introduce the network dependency the zero-network-requests criterion is checking for.
- **Trade-offs**:
  - No baseURL means every navigation in the spec must build its own file:// path — slightly more boilerplate than a relative goto(), accepted because it keeps the test honest about the 'no server' claim.
- **Fitness Function**: Opening the generated atlas HTML makes zero network requests beyond the initial local file:// document load — verified by tests/page.spec.ts records all Playwright `request` events across navigation and every subsequent interaction (click, filter toggle) and asserts the list stays empty.
### Use Playwright's bundled Chromium project (devices['Desktop Chrome'], no channel: 'chrome'), diverging from saturday-playwright-leaflet's system-Chrome project.
- **Rationale**: The claim's documented prerequisite is `pnpm exec playwright install chromium`, which fetches only the bundled browser. Leaflet's channel: 'chrome' needs a system Chrome install this slice provisions nothing for. The divergence from the sibling package is intentional, not an oversight — recorded here so a future reviewer doesn't 'fix' it back to match leaflet.
- **Trade-offs**:
  - This package's Playwright config is now inconsistent with saturday-playwright-leaflet's — two valid patterns exist in the monorepo for different reasons, which a future architect pass should document in a shared convention note rather than silently diverge again a third time.
- **Fitness Function**: test:page passes in a clean checkout after only `pnpm exec playwright install chromium` — verified by QA runs both commands from a clean clone per the claim's acceptance criterion and records the result in qa-report.md.
### Add @playwright/test ^1.65.1 as a new devDependency in packages/saturday-atlas/package.json, alongside (not replacing) the existing playwright ^1.65.1 devDependency.
- **Rationale**: The existing playwright devDependency is consumed only by scripts/record-demo.mjs's programmatic chromium launch (verified by grep) — a different API from the Playwright Test runner's test()/expect()/defineConfig that tests/page.spec.ts needs. Pinning @playwright/test to ^1.65.1 matches the range already resolved for that package via saturday-playwright-leaflet's devDependency, so pnpm resolves one version workspace-wide.
- **Trade-offs**:
  - Two playwright-family packages now live in the same package.json; a reader must know which one each file under tests/ or scripts/ needs.
- **Fitness Function**: @playwright/test resolves to a single version across the workspace after this change — verified by After `pnpm install`, `pnpm why @playwright/test` shows one resolved version (1.65.1) across every consuming package.
### tests/page.spec.ts imports scanDirectory, buildAtlas and renderAtlasPage from the package's own public surface (src/index.ts's exports, i.e. '@orieken/saturday-atlas' or a root-relative import), never from src/report/* or src/scan/* directly.
- **Rationale**: src/index.ts already re-exports all three (lines 3 and 5) — confirmed by reading the file. Testing through the declared public surface means a future internal refactor of src/report or src/scan can't silently break this test without also breaking the package's documented contract, and the test models what an actual external consumer of this package can do.
- **Trade-offs**:
  - None of substance — the public exports already cover everything this test needs.
- **Fitness Function**: tests/page.spec.ts contains no import path under src/report/ or src/scan/ — verified by Grep tests/page.spec.ts for 'src/report' or 'src/scan' import specifiers during code review. Not yet wired into CI as an automated import-boundary lint — that would be a natural addition for atlas-ci (slice 3), out of this slice's scope.
### Add the literal <script>-text selector to an existing tangled-suite page's initializeElements() via the existing registerElement(name, ElementClass, selector) call, rather than a new fixture file or a second synthetic atlas.
- **Rationale**: tangled-suite's established registration pattern (see fixtures/tangled-suite/lib/site/home.page.ts:14-15) is the only place a selector string reaches the scanner. One more registerElement call on an existing page keeps the escaping criterion inside the same atlas build as every other Page criterion, instead of maintaining a second fixture suite for one case.
- **Trade-offs**:
  - The chosen page's node in the Atlas now carries one element whose only purpose is this test, slightly muddying that page's fixture intent for anyone reading it cold without this note.
- **Fitness Function**: judgment-only — tangled-suite's established registration pattern (see fixtures/tangled-suite/lib/site/home.page.ts:14-15) is the only place a selector string reaches the scanner. One more registerElement call on an existing page keeps the escaping criterion inside the same atlas build as every other Page criterion, instead of maintaining a second fixture suite for one case.
### Add the 200-node byte-size assertion as a new case in the existing tests/render.test.ts (Vitest), not in the Playwright suite.
- **Rationale**: Byte size is a pure property of renderAtlasPage()'s string output and needs no browser. Keeping it in Vitest matches shared/rules/testing-conventions.md's test-level table (unit/integration vs. browser) and keeps this check fast — milliseconds, not a browser launch.
- **Trade-offs**:
  - The 1 MB budget is now verified against a synthetic atlas, not a real one — a real 200-node suite could render differently if a future template change adds per-node markup that only shows up with real (non-synthetic) node data.
- **Fitness Function**: Rendered Atlas HTML for a 200-node synthetic suite stays under 1,048,576 bytes (1 MiB) — verified by Vitest case in tests/render.test.ts: Buffer.byteLength(renderAtlasPage(syntheticAtlas), 'utf8') < 1_048_576, run on every `pnpm --filter @orieken/saturday-atlas run test`.

## Component Placement

- `playwright.config.ts` → config layer, `packages/saturday-atlas/playwright.config.ts` — Package-root Playwright Test config, sibling to the existing vitest.config.ts, following saturday-playwright-leaflet's precedent for config placement.
- `page.spec.ts` → test layer, `packages/saturday-atlas/tests/page.spec.ts` — Browser test of the Atlas tool's own generated output page; lives beside the existing Vitest tests, distinguished by the .spec.ts suffix the testMatch scoping relies on.
- `200-node byte-size assertion` → test layer, `packages/saturday-atlas/tests/render.test.ts` — Pure string-size check on renderAtlasPage()'s output — no browser needed, belongs in the existing Vitest unit-level file.
- `<script>-text selector fixture` → test fixture layer, `packages/saturday-atlas/fixtures/tangled-suite (developer picks one existing *.page.ts)` — Reuses the existing registerElement() registration pattern already present in tangled-suite instead of adding a new fixture file.

## Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: Test Automation — a plain Playwright Test of saturday-atlas's own generated tooling page (precedent: saturday-playwright-leaflet), not a Site-Centric BasePage/BaseFlow suite under test, since the subject is the Atlas tool's output page itself., Feature Delivery — the passing test:page run and the measured 200-node byte size are evidence atlas-ci (slice 3, out of scope here) will wire into CI.

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [PASS] Test files consume only @orieken/saturday-atlas's declared public exports (src/index.ts), never a src/report/* or src/scan/* path directly — Verified by reading src/index.ts: scanDirectory, buildAtlas and renderAtlasPage are already exported (lines 3 and 5) — the test needs no internal reach-through.
- [PASS] The new @playwright/test devDependency is confined to devDependencies and test-only files — no src/ (domain/use-case) file imports it — Confirmed by grep: the existing 'playwright' devDependency is used only by scripts/record-demo.mjs; the new '@playwright/test' will be used only by playwright.config.ts and tests/page.spec.ts.
- [PASS] Vitest and Playwright Test partition packages/saturday-atlas/tests/ by file suffix with no overlapping glob — vitest.config.ts:6 include is 'tests/**/*.test.ts'; the architected playwright.config.ts testMatch is '**/*.spec.ts' — disjoint suffixes, confirmed against the actual file.

## Anti-Pattern Check

- Premature generalization: not found — No new abstraction introduced; the test consumes existing public exports and the existing fixture registration pattern as-is.
- Leaky abstraction: not found — Test is written against the package's declared public surface, not its internals.
- Distributed monolith: not found — Single package change; no new service or cross-package coupling introduced.

## Fitness Functions

- **pnpm --filter @orieken/saturday-atlas run test (Vitest) and run test:page (Playwright) each load only their own files**
  - **Verification**: Run both commands from a clean install; either erroring while parsing the other's test syntax fails the check.
  - **Owner**: developer
- **Opening the generated atlas HTML makes zero network requests beyond the initial local file:// document load**
  - **Verification**: tests/page.spec.ts records all `request` events across navigation and every interaction; asserts none beyond the initial file:// load.
  - **Owner**: QA
- **Every Page acceptance criterion in features/saturday-atlas.md is exercised by an automated browser test**
  - **Verification**: tests/page.spec.ts, run via pnpm --filter @orieken/saturday-atlas run test:page
  - **Owner**: QA
- **Rendered Atlas HTML stays under 1 MiB (1,048,576 bytes) for a 200-node synthetic suite**
  - **Verification**: Vitest case in tests/render.test.ts: Buffer.byteLength(renderAtlasPage(syntheticAtlas), 'utf8') < 1_048_576
  - **Owner**: QA
- **@playwright/test resolves to a single version across the workspace after this change**
  - **Verification**: After `pnpm install`, `pnpm why @playwright/test` shows one resolved version (1.65.1).
  - **Owner**: developer
- **tests/page.spec.ts contains no import path under src/report/ or src/scan/**
  - **Verification**: Grep tests/page.spec.ts for those specifiers during code review; not yet wired into CI (a natural atlas-ci, slice 3, addition).
  - **Owner**: architect

## Refactoring Opportunities

None

## Developer Handoff Notes

- 'Zero network requests' is asserted as zero requests beyond the initial file:// document load (matches the spec's intent — no network call, not no file load). Record Playwright `request` events from page.goto through every interaction and assert that list stays empty.
- Add the <script>-text selector via an existing tangled-suite page's registerElement() call (pattern: fixtures/tangled-suite/lib/site/home.page.ts:14-15) — no new fixture file needed.
- playwright.config.ts: testDir './tests', testMatch '**/*.spec.ts', no webServer, bundled Chromium project (devices['Desktop Chrome'], no channel: 'chrome').
- Add @playwright/test ^1.65.1 as a devDependency distinct from the existing playwright ^1.65.1 (scripts/record-demo.mjs only) — do not consolidate or remove either.
- Import scanDirectory/buildAtlas/renderAtlasPage from the package's own index export, not from src/report/* or src/scan/* paths.
- The 200-node byte-size assertion belongs in tests/render.test.ts (Vitest), not the Playwright suite — it needs no browser.
- The loom repo graph (mcp__loom__* tools) was unavailable in this session — all placement and boundary checks above were made by reading the actual files (src/index.ts, vitest.config.ts, saturday-playwright-leaflet's config, tangled-suite fixtures) rather than querying the graph.

## Open Architectural Questions

None
