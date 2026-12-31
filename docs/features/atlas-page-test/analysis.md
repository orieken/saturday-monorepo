---
feature: "atlas-page-test"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/playwright.config.ts", "packages/saturday-atlas/tests/page.spec.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-a.element.ts", "packages/saturday-atlas/package.json", "pnpm-lock.yaml", "packages/saturday-atlas/tests/render.test.ts", "packages/saturday-atlas/README.md"]
issue_refs: ["intake/atlas-page-test", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: atlas-page-test

## Summary

Saturday Atlas already renders a self-contained HTML page (packages/saturday-atlas/src/report/template.ts + render.ts) implementing every Page acceptance criterion from features/saturday-atlas.md — layered node columns, good/sideways/wrong edge colouring and animation, reduced-motion handling, click-to-dim, finding selection, a Problems-only filter, and escaping of scanned-suite text so it cannot break out of the inline <script> JSON blob. This slice (2 of 3; atlas-type-resolver was slice 1, atlas-ci is slice 3 and out of scope) adds the missing proof: a Playwright test that generates the atlas of fixtures/tangled-suite, opens the resulting HTML the way a user would (a file:// URL, no server, since the page is fully self-contained), and asserts every Page criterion plus zero network requests. It also measures the rendered HTML's byte size for a synthetic 200-node atlas against the spec's under-1-MB requirement. The developer changes the page only where a criterion is found to fail — this slice is a test to write, not new page behavior.

### Acceptance Criteria

- Open the generated atlas HTML from disk and confirm it makes zero network requests.
  - Example: Record all `request` events on the Playwright page during navigation and every subsequent interaction; assert none beyond the initial local file:// document load.
- Confirm each class and each test file touching the site model appears as a node in its layer's column.
  - Example: Scan fixtures/tangled-suite; assert the rendered SVG has one .node per Atlas node the scan produced, grouped under its layer's column title.
- Confirm a good edge renders green and animates in its direction.
  - Example: Assert an `.edge.good` element exists and its CSS has the `flow` animation applied (non-'none' animation-name).
- Confirm a sideways edge renders amber and does not flash.
  - Example: Assert an `.edge.sideways` element exists with no `flash` animation.
- Confirm a wrong edge renders red and flashes.
  - Example: Assert an `.edge.wrong` element exists and its CSS has the `flash` animation applied.
- Confirm that when the browser requests reduced motion, no edge animates and red edges stay red.
  - Example: Launch the Playwright context with `reducedMotion: 'reduce'`; assert every `.edge` has `animation-name: none` and `.edge.wrong` keeps its red stroke colour.
- Confirm clicking a node dims every unconnected node and edge, and the panel lists its dependencies, dependents, registered elements and findings.
  - Example: Click a `.node`; assert unrelated `.node`/`.edge` elements gain the `.dim` class and `#panel` renders 'Depends on', 'Used by', and (where present) an elements table and Findings section for that node.
- Confirm clicking a finding selects the node it is about and the panel shows the file and line.
  - Example: Click a `.finding` button; assert the matching node gains `.selected` and `#panel` shows a `.where` element with that finding's file:line.
- Confirm switching on 'Problems only' hides every green edge and every node with no finding and no amber or red edge.
  - Example: Check `#problems`; assert no `.edge.good` remains visible and no clean node (no finding, no non-good edge) remains in the DOM/visible set.
- Confirm a selector or file name holding literal `<script>` text renders as visible text and runs no script.
  - Example: Add a registered element with a selector containing `<script>alert(1)</script>` to fixtures/tangled-suite; assert the panel shows that literal text via textContent and no `alert` dialog fires.
- Confirm the HTML file holds no source line beyond the line each finding's snippet quotes.
  - Example: Read the generated HTML as text; assert it contains no fixture source line that is not one of the `findings[].snippet` values embedded in the Atlas JSON.
- Measure the rendered HTML file's byte size for a 200-node atlas and confirm it is smaller than 1 MB.
  - Example: Build a synthetic Atlas with 200 nodes via renderAtlasPage(); assert Buffer.byteLength(html, 'utf8') < 1_048_576 and record the measured byte count.
- Run `pnpm --filter @orieken/saturday-atlas run test:page` locally after `pnpm exec playwright install chromium` and confirm it passes.
  - Example: QA runs both commands from a clean checkout and records the result in qa-report.md.

### Non-Functional Requirements

- **performance**: The self-contained Atlas HTML page MUST stay under 1 MB for a 200-node scanned suite. (Atlas HTML file size for a 200-node suite 1.048576e+06bytes)
- **security**: A scanned suite's file name or selector text — data from outside this package's control — MUST be rendered only as escaped text inside the generated HTML page, never as markup or script, even though the escaping logic itself is pre-existing and unchanged by this slice; the new fixture case and Playwright spec must prove it holds against a real rendered page, not just the string-level check already in tests/render.test.ts.
- **other**: Opening the generated atlas HTML from disk MUST make zero network requests, matching the parent spec's Trust Boundaries section (no network call).

## Proposed Fitness Functions

- **Opening the generated atlas HTML in a browser makes zero network requests beyond the initial local file load.**
  - **Verification**: Playwright: record all `request` events across navigation and interaction in tests/page.spec.ts and assert none beyond the initial file:// document load.
  - **Owner**: QA
- **Every Page acceptance criterion in features/saturday-atlas.md (edge colour/animation, reduced motion, click-to-dim, finding selection, Problems-only filter, <script>-text escaping, no extraneous source lines) is exercised by an automated browser test.**
  - **Verification**: Playwright spec tests/page.spec.ts, run via `pnpm --filter @orieken/saturday-atlas run test:page`.
  - **Owner**: QA
- **The rendered Atlas HTML stays under 1 MB for a 200-node suite.**
  - **Verification**: Vitest case (tests/render.test.ts) building a synthetic 200-node Atlas and asserting Buffer.byteLength(renderAtlasPage(atlas), 'utf8') < 1_048_576.
  - **Owner**: QA
- **The new Playwright spec never collides with the existing Vitest tests/*.test.ts files in the same directory.**
  - **Verification**: playwright.config.ts's testMatch/testDir is scoped so `pnpm --filter @orieken/saturday-atlas run test` (Vitest) and `run test:page` (Playwright) each pick up only their own files; confirmed by running both commands and checking neither errors on the other's files.
  - **Owner**: developer

## Out of Scope

- CI wiring of the Playwright test into .github/workflows/packages.yml (atlas-ci, slice 3 of 3) — per this claim's explicit Out of Scope.
- Any redesign of the atlas page's behavior or DOM structure — the developer changes template.ts/render.ts only where a specific Page criterion is found to fail, per the claim's Summary.
- Publishing @orieken/saturday-atlas to npm.
- Running the scanned suite's own tests, or reading its coverage or trace data (parent spec's Out of Scope, unchanged).

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: Test Automation — this is a plain-Playwright test of saturday-atlas's own generated tooling page (precedent: saturday-playwright-leaflet), not a Site-Centric BasePage/BaseFlow suite under test, since the subject here is the atlas tool's output page itself., Feature Delivery — the measured HTML-size result and the passing test:page run are evidence atlas-ci (slice 3) will point to when it wires this into CI.

### Domain Events (Event Storming Lite)

- **Commands**: None
- **Events Produced**: None
- **Owning Aggregates**: None
- **Read Models / Projections**: None

### Affected Components

- `packages/saturday-atlas/playwright.config.ts` — New: Playwright config for the atlas page test. Uses the bundled Chromium project (not saturday-playwright-leaflet's system `channel: 'chrome'`), matching the claim's `pnpm exec playwright install chromium` step; no webServer block, since the generated page is fully self-contained and opens via a file:// URL; testMatch scoped to avoid picking up the existing tests/*.test.ts Vitest files.
- `packages/saturday-atlas/tests/page.spec.ts` — New: generates the atlas of fixtures/tangled-suite in-process (scanDirectory + renderAtlasPage), writes it to a temp HTML file, opens it via file://, and asserts every Page acceptance criterion plus zero network requests.
- `packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-a.element.ts` — Add (or pick another existing fixture element for) a registered element selector containing literal `<script>` text, so the single tangled-suite-derived atlas also covers the escaping criterion instead of needing a second synthetic atlas just for that case.
- `packages/saturday-atlas/package.json` — Add `@playwright/test` devDependency (pin to the `^1.65.1` already resolved elsewhere in pnpm-lock.yaml) and a new `test:page` script.
- `pnpm-lock.yaml` — Updated by `pnpm install` after adding the new devDependency to packages/saturday-atlas/package.json.
- `packages/saturday-atlas/tests/render.test.ts` — Add a Vitest case building a synthetic 200-node Atlas and asserting the rendered HTML's byte size stays under 1 MB; the measured size is recorded for qa-report.md.
- `packages/saturday-atlas/README.md` — Document the new `test:page` script, the `pnpm exec playwright install chromium` prerequisite, and what the Playwright test covers.

### Data Model Changes

None

### API Changes

None

### New Dependencies

- @playwright/test (devDependency, packages/saturday-atlas/package.json), pinned to ^1.65.1 to match the version already resolved elsewhere in pnpm-lock.yaml

## Task List

None

### Developer Tasks

1. Add `@playwright/test` (^1.65.1) as a devDependency in packages/saturday-atlas/package.json and run pnpm install to update pnpm-lock.yaml.
2. Create packages/saturday-atlas/playwright.config.ts: bundled Chromium project (no `channel: 'chrome'`), no webServer block, and testMatch/testDir scoped so it never picks up the existing tests/*.test.ts Vitest files.
3. Add a `"test:page": "playwright test"` script to packages/saturday-atlas/package.json.
4. Create packages/saturday-atlas/tests/page.spec.ts with a beforeAll that calls scanDirectory('fixtures/tangled-suite') and renderAtlasPage(), writes the HTML to a temp file, and a beforeEach that navigates to it via a file:// URL.
5. Add a registered element selector containing literal `<script>` text to one fixture class in fixtures/tangled-suite so the generated atlas also covers the escaping Page criterion.
6. Write Playwright assertions for every Page acceptance criterion: node-per-class/test-file, good/sideways/wrong edge colour and animation state, reduced-motion handling, click-node dim and panel content, click-finding selection and file/line, 'Problems only' filter, `<script>` text rendering, no extraneous source lines, zero network requests.
7. Add a Vitest case (tests/render.test.ts) building a synthetic 200-node Atlas, rendering it, and asserting the HTML byte size is under 1 MB; note the measured size for QA to carry into qa-report.md.
8. Run `pnpm exec playwright install chromium` and `pnpm --filter @orieken/saturday-atlas run test:page` locally to confirm the suite passes before handing off.
9. Where a Page criterion fails against the current implementation, fix only packages/saturday-atlas/src/report/template.ts or render.ts narrowly to satisfy that criterion — do not redesign the page.

### QA Tasks

1. Run `pnpm --filter @orieken/saturday-atlas run test:page` locally (after `pnpm exec playwright install chromium`) and confirm every Page acceptance criterion passes; record the result in qa-report.md.
2. Confirm the Playwright spec records zero network requests beyond the initial file:// document load across the full test run.
3. Record the measured HTML file size for the 200-node synthetic atlas in qa-report.md against the under-1-MB requirement.
4. Run `pnpm --filter @orieken/saturday-atlas run test` (Vitest) and confirm it is unaffected by the new Playwright config/spec.
5. Confirm coverage on changed lines is at least 85% and no changed function exceeds cyclomatic complexity 7.

### Tech Writer Tasks

1. Update packages/saturday-atlas/README.md to document the `test:page` script, the `pnpm exec playwright install chromium` prerequisite, and what the Playwright test covers.
2. Persist analysis.md and the other pipeline artifacts to docs/features/atlas-page-test/ per the Documentation Persistence Convention.

### DevOps Tasks

None

## Edge Cases and Risks

- Playwright's default testMatch also matches *.test.ts files already in tests/, which are Vitest-only.: Scope playwright.config.ts's testMatch to only *.spec.ts so Playwright never tries to load the Vitest test files.
- page.goto('file://...') for the main document may itself surface as a request/network event depending on how Playwright instruments file:// navigation.: Assert the zero-network-requests criterion by allowing exactly the one main-frame file:// document request and asserting no others, or by checking only requests observed after the initial load completes; document the chosen interpretation in the spec's comments.
- fixtures/tangled-suite has far fewer than 200 nodes, so it cannot exercise the <1MB-for-200-nodes criterion directly.: Verify that criterion with a separate synthetic 200-node Atlas object through renderAtlasPage(), not by scanning the fixture suite.
- A scanned suite's selector or file name could contain literal <script> text, which could close the inline <script> element if unescaped.: Already escaped by render.ts (`<` to `\u003c`); this slice adds a fixture case so the Playwright test exercises that escaping against a real rendered page, not just render.test.ts's string-level check.

## Definition of Done

- Every Page acceptance criterion in features/saturday-atlas.md has a passing assertion in the new Playwright spec, run via `pnpm --filter @orieken/saturday-atlas run test:page`.
- The spec confirms zero network requests when the generated atlas HTML is opened from disk.
- A synthetic 200-node Atlas's rendered HTML is measured and confirmed under 1 MB; the measured size is recorded in qa-report.md.
- `pnpm --filter @orieken/saturday-atlas run test:page` runs locally and passes after `pnpm exec playwright install chromium`.
- The existing Vitest suite (`pnpm --filter @orieken/saturday-atlas run test`) is unaffected by the new Playwright config/spec.
- code-reviewer has approved the new config, spec and fixture changes against ARCHITECTURE_RULES.md and shared/rules/design-principles.md.
- security-reviewer has confirmed the `<script>`-escaping fixture case and test prove the existing trust-boundary handling holds.
- Coverage on changed lines is at least 85%; no changed function exceeds cyclomatic complexity 7.
- packages/saturday-atlas/README.md documents the new test:page workflow.
- No change is made to any CI workflow file (deferred to atlas-ci).
