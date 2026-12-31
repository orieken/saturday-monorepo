---
feature: "atlas-type-resolver"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/source-files.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/scan/program.ts", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/fixtures/tangled-suite", "packages/saturday-atlas/tests/scanner.test.ts", "packages/saturday-atlas/tests/program.test.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/tests/source-files.test.ts", "packages/saturday-atlas/README.md", "DOMAIN_DICTIONARY.md"]
issue_refs: ["intake/atlas-type-resolver", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: atlas-type-resolver

## Summary

Saturday Atlas's prototype scanner resolves every class reference by matching identifier text against a single name-keyed map, so two classes that share a name in different files collide, an aliased import resolves to the alias instead of the real class, and a barrel re-export never reaches the declaring file. This slice replaces that name-matching resolver with a ts.Program-backed TypeChecker in packages/saturday-atlas/src/scan/, so every edge, verdict and smell finding in the generated Atlas points at the class the suite's own imports actually mean. It also closes the failure-mode gaps the prototype left open: an unknown --fail-on value and a missing scan directory both fall through silently today instead of exiting 2, and there is no god-page fixture case yet. The Playwright page test and CI wiring are separate, already-queued slices and are explicitly out of scope here. Re-analysis note: this run re-enters the analyst stage after a re-claim caused solely by two pre-ship infra failures (ui-suite exit 3, Docker not running; then exit 1, a Chrome crash from two orders running the UI suite at once) — the request, spec digest, and scope are unchanged, and the codebase already shows this analysis fully carried out, so this stage makes no new file changes and reaffirms the prior analysis.

### Acceptance Criteria

- Resolve two classes that share a name in different files so each reference links to the class its own file imports, not to the other file's class of the same name.
  - Example: fixtures/tangled-suite gains two same-named classes in different files; each reference resolves to the class its own file imports.
- Resolve an aliased import to the class it aliases.
  - Example: `import { CartPage as Cart }` followed by a reference to `Cart` produces an edge that targets `CartPage`.
- Resolve a class re-exported through an index.ts barrel to the file that declares it.
  - Example: A barrel `index.ts` re-exports `CartPage` from `cart.page.ts`; the edge targets the `CartPage` declared in `cart.page.ts`.
- Resolve a flow's `getPage('cartPage')` call to the page the site registers under that name.
  - Example: `Shop.registerPage('cartPage', CartPage)` plus a flow calling `getPage('cartPage')` produces an edge from the flow to `CartPage`.
- Judge a dependency from a higher layer to a lower layer as verdict `good`.
- Judge a flow that depends on another flow as verdict `good`.
- Judge a page that depends on another page as verdict `sideways`.
- Judge a dependency between two classes in one layer other than Flow as verdict `sideways`.
- Judge a dependency from a lower layer to a higher layer as verdict `wrong`.
- Report no edge for a page's `BaseSite`-typed constructor parameter, and report `wrong` for a page's reference to a concrete site class.
  - Example: `CartPage(page, site: BaseSite)` produces no edge to `BaseSite`; a page referencing `Shop` directly produces a `wrong` edge to `Shop`.
- Report a Finding with that smell's id, severity, file and line for every smell in the smell table, and add a `god-page` case to fixtures/tangled-suite so every smell has a fixture case.
  - Example: A page fixture with more than 20 public members or more than 200 lines reports a `god-page` finding.
- Run `saturday-atlas scan <dir> --out atlas.html`, write one HTML file, and exit 0.
- Given `--json <path>`, write a JSON file whose top-level keys are `meta`, `nodes`, `edges` and `findings`.
- Given `--fail-on error`, exit 1 when any finding has severity `error`.
- Given `--fail-on warning`, exit 1 when any finding has severity `error` or `warning`.
- Given an unknown `--fail-on` value, exit 2 with a usage message.
- Exit 2 with a message and write no file when the scanned directory does not exist.
- Write an empty map and exit 0 when the scanned directory holds no Saturday classes.
- Report a file with a syntax error on stderr and continue scanning the rest of the suite.
- Do not follow a symbolic link that points outside the scanned directory.
- Keep the Atlas HTML file free of any source line beyond the line each finding's snippet quotes, after the resolver change.
- Scan apps/ye-olde-magic-shop in under 5 seconds, and record the measured time.

### Non-Functional Requirements

- **performance**: The tool MUST scan apps/ye-olde-magic-shop in under 5 seconds. (scan duration for apps/ye-olde-magic-shop 5s)
- **security**: The scanner MUST NOT follow a symbolic link that resolves outside the directory the user names, since it reads only files under that directory and the generated page embeds the file paths it reads.

## Proposed Fitness Functions

- **Class references resolve through the ts.Program TypeChecker, never by raw identifier-text match.**
  - **Verification**: Vitest: two same-named classes in different files resolve to two distinct nodes (tests/scanner.test.ts).
  - **Owner**: developer
- **An unknown --fail-on value exits 2 and a missing scan directory exits 2, both with no file written.**
  - **Verification**: Vitest/CLI test invoking cli.ts's main() with each bad input and asserting the exit code and that no output file exists (tests/cli.test.ts).
  - **Owner**: developer
- **The scanner does not follow a symlink that escapes the scanned root.**
  - **Verification**: Vitest test with a fixture symlink pointing outside the scan root, asserting the linked-to file's classes are absent from the Atlas (tests/source-files.test.ts).
  - **Owner**: developer
- **saturday-atlas scan apps/ye-olde-magic-shop completes in under 5 seconds.**
  - **Verification**: Measured manually by qa-engineer and recorded in qa-report.md; no CI timing gate exists yet, since CI wiring is slice 3's scope (atlas-ci).
  - **Owner**: QA

## Out of Scope

- The Playwright test of the generated HTML page (atlas-page-test, slice 2 of 3).
- CI wiring of saturday-atlas into .github/workflows/packages.yml (atlas-ci, slice 3 of 3).
- Publishing @orieken/saturday-atlas to npm.
- Element instances as graph nodes (Decision 3 — element classes only).
- Fixing any smell the scanner reports — the atlas reports, it does not remediate.
- Running tests, or reading coverage or trace data — the atlas reads source only.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: Test Automation — the Saturday Framework conventions the scanner analyzes (BaseSite/BaseFlow/BasePage/BasePartial/BaseElement/BaseFilter)., Feature Delivery — the JSON output is the planned acceptance check for intake/golden-steps-through-site.md, and the contract that slice 3's CI wiring (atlas-ci) will consume.

### Domain Events (Event Storming Lite)

- **Commands**: ScanDirectory
- **Events Produced**: ClassReferenceResolved, AtlasBuilt, FindingReported
- **Owning Aggregates**: Atlas
- **Read Models / Projections**: Atlas JSON (meta/nodes/edges/findings), Atlas HTML page

### Affected Components

- `packages/saturday-atlas/src/scan/source-files.ts` — Owns the directory walk and must expose each file's parsed ts.SourceFile for program.ts's CompilerHost; also owns the symlink-escape rule.
- `packages/saturday-atlas/src/scan/class-index.ts` — resolve() previously keyed a single Map by class name, so two same-named classes collided — this is the exact Resolution defect the slice fixes; resolve() is now TypeChecker-symbol-based and keys nodes by file+name.
- `packages/saturday-atlas/src/scan/dependencies.ts` — classEdges, testEdges, importsOfTests and the site-registry accessor lookups now resolve through the checker-backed index.resolve instead of the identifier's literal text, so aliases and barrel re-exports resolve correctly.
- `packages/saturday-atlas/src/scan/scanner.ts` — Orchestrates ClassIndex + SiteRegistry + edge-building; constructs and threads the ts.Program/TypeChecker from program.ts through to ClassIndex and dependencies.ts.
- `packages/saturday-atlas/src/scan/program.ts` — New module: builds the ts.Program/TypeChecker shared across the scan pipeline from the explicit scanned file list, with no tsconfig lookup and no node_modules pull-in.
- `packages/saturday-atlas/src/cli.ts` — Validates the scanned directory exists (exit 2, no file written) and validates --fail-on against the known severities (exit 2, usage message) before scanning.
- `packages/saturday-atlas/fixtures/tangled-suite` — Carries fixture cases for the same-name collision, aliased import, barrel re-export (elements/index.ts), and the kingdom-wiki.page.ts god-page case.
- `packages/saturday-atlas/tests/scanner.test.ts` — Carries test evidence for the four Resolution criteria, the Verdicts criteria, and the smell/god-page criteria against the updated fixtures.
- `packages/saturday-atlas/tests/program.test.ts` — New test file covering the ts.Program/TypeChecker construction and its scoping to the exact scanned file list.
- `packages/saturday-atlas/tests/cli.test.ts` — New test file covering the CLI exit-code and validation behavior for --fail-on and missing-directory cases.
- `packages/saturday-atlas/tests/source-files.test.ts` — New test file covering the directory walk and the symlink-escape rule.
- `packages/saturday-atlas/README.md` — Documents the resolver and the validated --fail-on/exit-code behavior, removing the prior 'Prototype' resolution caveat.
- `DOMAIN_DICTIONARY.md` — Already carries the Saturday Atlas domain terms (Site Model, Layer, Dependency/Edge, Verdict, Smell, Finding, Atlas) this slice's acceptance criteria rely on; verified consistent, no further edit needed.

### Data Model Changes

None

### API Changes

- `Atlas JSON output (meta/nodes/edges/findings)` — Node identity for classes no longer collides by name: two same-named classes in different files now produce two distinct nodes with distinct ids (declaration-scoped, not bare-name). A suite that previously had such a collision will see additional nodes and edges that were previously silently merged. The JSON's top-level shape is unchanged.

### New Dependencies

None

## Task List

None

### Developer Tasks

1. Build a ts.Program from the scanned suite's file list in source-files.ts/program.ts, and expose its TypeChecker to the rest of the scan/ pipeline.
2. Rewrite ClassIndex.resolve() in class-index.ts to resolve an identifier through the TypeChecker's symbol/alias resolution, keyed by the resolved declaration rather than raw name text.
3. Update classEdges, testEdges, importsOfTests and the site-registry accessor lookups in dependencies.ts to resolve through the TypeChecker-backed resolve(), so aliased imports and barrel re-exports resolve to the declaring class.
4. Thread the TypeChecker through scanner.ts's buildAtlas/scanDirectory so ClassIndex and dependencies.ts share one Program per scan.
5. Validate the scanned directory exists in cli.ts before scanning; exit 2 with a usage message and write no file when it does not.
6. Validate --fail-on against the known severities (error, warning) in cli.ts; exit 2 with a usage message on any other value.
7. Handle a file with a TypeScript syntax error: report its path to stderr and continue scanning the remaining files instead of throwing.
8. Make the directory walk in source-files.ts skip (not follow) a symbolic link whose resolved path falls outside the scanned root.
9. Confirm fixtures/tangled-suite's existing cases (same-named classes, aliased import, barrel re-export via elements/index.ts, and the kingdom-wiki.page.ts god-page) still cover every Resolution and Smells acceptance criterion.
10. Confirm the HTML template still embeds no source line beyond each finding's snippet after the resolver change.
11. Run saturday-atlas scan against apps/ye-olde-magic-shop and record the measured wall-clock time against the under-5-second requirement.

### QA Tasks

1. Write Vitest cases for the four Resolution acceptance criteria: same-name collision, aliased import, barrel re-export, and getPage-by-registered-name.
2. Write Vitest cases for the Verdicts acceptance criteria, including the BaseSite-constructor-is-not-an-edge rule and the concrete-site-reference-is-wrong rule.
3. Write Vitest cases asserting every smell in the smell table, god-page included, produces a Finding with the correct id, severity, file and line against the updated fixtures/tangled-suite.
4. Write CLI tests for exit codes: 0 on success, 1 on a --fail-on match, 2 on an unknown --fail-on value, and 2 on a missing directory.
5. Write tests for the three remaining Edge Cases: no Saturday classes in the directory, a file with a syntax error, and a symlink pointing outside the directory.
6. Measure and record the scan time against apps/ye-olde-magic-shop in qa-report.md against the under-5-second requirement.
7. Run the full packages/saturday-atlas test suite and confirm coverage on changed lines is at least 85%.

### Tech Writer Tasks

1. Update packages/saturday-atlas/README.md to remove the 'Prototype' resolution caveat, and document the validated --fail-on values and the exit codes (0, 1, 2) for each case.
2. Persist analysis.md and the other pipeline artifacts to docs/features/atlas-type-resolver/ per the Documentation Persistence Convention.

### DevOps Tasks

None

## Edge Cases and Risks

- The scanned directory does not exist.: cli.ts checks for the directory before calling scanDirectory; exits 2 with a usage-style message and writes no HTML or JSON file.
- The directory has no Saturday classes.: scanDirectory returns an Atlas with empty nodes, edges and findings; cli.ts writes that empty map and exits 0.
- A file has a TypeScript syntax error.: The scan step surfaces program.getSyntacticDiagnostics for that file, logs its path to stderr, and continues scanning the remaining files instead of throwing.
- A symbolic link inside the scanned directory points outside it.: The directory walk resolves each entry's real path via lstatSync/realpathSync and skips any entry whose resolved path falls outside the scanned root.
- Two classes share a name in different files.: ClassIndex resolves by TypeChecker symbol/declaration and keys nodes by file+name, not by name alone, so each reference links only to the class its own file imports.
- A page's constructor parameter is typed BaseSite rather than a concrete site.: classEdges in dependencies.ts treats a reference to the base class itself as not a dependency edge, while a reference to a concrete BaseSite subclass still produces a wrong edge.
- ts.Program resolution could reach outside the scanned directory (via node_modules or a tsconfig 'extends').: The Program is constructed from the explicit file list source-files.ts already enumerates, with a custom CompilerHost and compiler options that skip tsconfig lookup and node_modules resolution, keeping the checker scoped to the same root the symlink rule protects.

## Definition of Done

- Every acceptance criterion listed above has a passing Vitest test, including the new fixtures/tangled-suite cases.
- No class reference resolves by name text alone anywhere in src/scan/ — resolution goes through the ts.Program TypeChecker.
- saturday-atlas scan apps/ye-olde-magic-shop completes in under 5 seconds; the measured time is recorded in qa-report.md.
- code-reviewer has approved the implementation against ARCHITECTURE_RULES.md and shared/rules/design-principles.md.
- Coverage on changed lines is at least 85%, and no function in the diff exceeds cyclomatic complexity 7.
- packages/saturday-atlas/README.md reflects the validated resolver and the --fail-on/exit-code behavior.
- DOMAIN_DICTIONARY.md's Saturday Atlas terms are consistent with the implementation's actual vocabulary.
