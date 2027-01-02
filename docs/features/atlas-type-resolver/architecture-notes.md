---
feature: "atlas-type-resolver"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site Model", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/program.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/cli.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-type-resolver

## Structural Decisions

### Thread one shared ts.Program/TypeChecker per scan (built in new module scan/program.ts from the explicit scanned file list) through ClassIndex and dependencies.ts, and resolve every class reference via checker.getSymbolAtLocation — following an alias to checker.getAliasedSymbol — instead of matching identifier text against a name-keyed map.
- **Rationale**: This is the one change that fixes all three resolution defects the analyst identified at once: a same-named class in another file, an aliased import, and a barrel re-export all resolve correctly only once identity comes from the compiler's own symbol table rather than from the identifier's literal text.
- **Trade-offs**:
  - Building a ts.Program is heavier than a per-identifier text scan, but it is scoped to exactly the files source-files.ts already read (no tsconfig/node_modules resolution), which keeps the cost bounded enough to meet the <5s NFR.
  - program.ts's CompilerHost fakes file resolution against an in-memory map; it must stay in lockstep with source-files.ts's file list — if the two diverge, resolution silently falls back to 'unresolved' rather than throwing, so a future change to the file walk must be checked against program.ts's host, not assumed compatible.
- **Fitness Function**: Every class reference resolves through the ts.Program TypeChecker's symbol, never through raw identifier-text matching. — verified by Vitest: two same-named classes in different files produce two distinct nodes; an aliased import and a barrel re-export both resolve to the declaring class (tests/scanner.test.ts, tests/program.test.ts).
### Give every class declared inside the scanned suite a declaration-scoped node id (class:<file.path>#<name>, minted by declaredClassId() in class-index.ts), while a saturday-core/base class with no declaration in the suite keeps the legacy bare-name id (class:<name>, minted by classId()).
- **Rationale**: Declaration-scoping is required so two same-named classes in different files produce two distinct nodes, which is the Resolution acceptance criterion this slice exists to satisfy. Bare-name ids stay for the fixed, closed set of framework base classes that BASE_CLASS_KIND/CORE_CLASS_KIND already key by name and that have no file in the scanned suite to scope against.
- **Trade-offs**:
  - Two id schemes now coexist inside one id namespace. Any code outside class-index.ts that builds or parses one of these ids must branch on isExternal/file rather than assume a single format — recorded as the architectural flag for report/template.ts and any future smell or verdict logic.
  - A class's id changes if its declaring file is renamed or moved, which is fine for a point-in-time Atlas but would need revisiting before ids are ever diffed or persisted across scans.
- **Fitness Function**: A class declared in the scanned suite always carries a file-scoped id; a class resolved only by name carries a bare-name id; the two id constructors (classId, declaredClassId) are the only place either format is produced. — verified by Vitest: scanner.test.ts's same-name-collision case asserts two distinct ids for the colliding classes; a grep-based check (not yet wired to CI) that only class-index.ts calls classId()/declaredClassId() would close this.
### Build the ts.Program from an explicit in-memory file list via a custom CompilerHost (scan/program.ts), with noLib: true and types: [], rather than reading a real tsconfig.json or resolving through node_modules. resolveModuleNames only ever resolves a relative specifier against the scanned file list; a bare (package) specifier is always left unresolved.
- **Rationale**: Bounds the checker's universe to exactly the files already read under the symlink-protected scan root. A real tsconfig/node_modules lookup would reopen the symlink-escape surface the NFR closes and would pull in resolution work the <5s scan-time NFR can't absorb.
- **Trade-offs**:
  - No real lib.d.ts means any reference to a genuine DOM/Node/lib.es2020 global is unresolved to the checker — acceptable because Atlas only needs declaration/symbol identity for classes the suite itself declares or imports, never full type-checking.
  - A class re-exported through a bare package specifier (not a relative path) will not resolve, by design. No acceptance criterion requires that case, and none of fixtures/tangled-suite's barrel re-exports use one; flagged as an open question below for whether a future slice needs it.
- **Fitness Function**: buildProgram() never reads a tsconfig.json and never resolves a node_modules import; module resolution is scoped to exactly the scanned file list. — verified by Vitest: program.test.ts asserts resolveModuleNames returns undefined for a non-relative specifier and for a relative specifier absent from the scanned file list.
### Keep domain/model.ts and domain/rules.ts free of any import from the 'typescript' package. All ts.Program/ts.TypeChecker/ts.Node handling stays inside scan/ (including the new program.ts), which converts everything to the plain RawEdge/AtlasNode shapes domain/rules.ts judges.
- **Rationale**: Reaffirms the dependency direction this package already had before this slice (ARCHITECTURE_RULES.md §I: inner layers never import outer-layer/framework code). scan/ remains the sole adapter layer permitted to depend on the TypeScript compiler API; domain/ stays a pure, framework-agnostic judge of verdicts and smells.
- **Trade-offs**:
  - No new trade-off introduced — this is a boundary check on an existing decision, not a new one.
- **Fitness Function**: No file under src/domain/ imports from the 'typescript' package. — verified by Verified this session by reading domain/model.ts and domain/rules.ts's import lists directly — both import only from './model', neither imports 'typescript'. The loom graph MCP server was not registered this session (no mcp__loom__* tools resolved), so this was checked by reading imports rather than querying the dependency graph; say so per the architect contract's fallback note. Recommend a dependency-cruiser rule ('./src/domain' never depends on 'typescript') before slice 3 (atlas-ci) wires CI, so this stops being judgment-only.
### cli.ts validates, in order, that the positional directory argument names an existing directory and that --fail-on (when given) is one of the known severities, each failing with exit 2, a usage message on stderr, and no file written — before scanDirectory() is ever called.
- **Rationale**: Matches the analyst's two exit-2 acceptance criteria exactly and keeps invalid input from reaching the scan pipeline or producing partial output.
- **Trade-offs**:
  - A request with both a bad directory and a bad --fail-on reports only the directory error, since validation short-circuits on the first failure. No acceptance criterion asks for combined error reporting, so this is accepted as-is.
- **Fitness Function**: An unknown --fail-on value exits 2 and a missing/non-directory scan path exits 2; neither writes an output file. — verified by Vitest: cli.test.ts invokes main() with each bad input and asserts the exit code and the absence of the output file.
### source-files.ts's directory walk resolves each entry's realpath and skips (does not recurse into) a symbolic link whose realpath falls outside the scan root's own realpath, via escapesRoot(), checked once per directory entry.
- **Rationale**: Satisfies the NFR that the scanner must not follow a symlink resolving outside the named directory, without a second pass or an allow-list.
- **Trade-offs**:
  - lstatSync/realpathSync run once per directory entry, adding filesystem syscalls beyond a walk with no symlink defense. At the apps/ye-olde-magic-shop scale (one app's suite) this stays inside the <5s NFR; would need re-measuring if Atlas were ever pointed at a workspace root with many symlinked packages.
- **Fitness Function**: The scanner never follows a symbolic link whose target resolves outside the scanned root. — verified by Vitest: source-files.test.ts uses a fixture symlink pointing outside the scan root and asserts the linked-to file's classes are absent from the result.

## Component Placement

- `buildProgram()/ProgramAndChecker (scan/program.ts)` → Interface Adapters layer, `packages/saturday-atlas/src/scan/program.ts` — Owns the single ts.Program/TypeChecker construction for the whole scan — the gateway between the filesystem's already-parsed ASTs and the compiler API's symbol resolution. domain/ never sees a ts.Program.
- `ClassIndex.resolve()` → Interface Adapters layer, `packages/saturday-atlas/src/scan/class-index.ts` — Converts a ts.Identifier reference into a plain node-id string via the shared TypeChecker, hiding all ts.Symbol/ts.Declaration handling from dependencies.ts and from domain/rules.ts.
- `classEdges / testEdges / importsOfTests / readSiteRegistry` → Interface Adapters layer, `packages/saturday-atlas/src/scan/dependencies.ts` — Walks each declared class's and test file's AST and resolves every reference and registry lookup through ClassIndex.resolve(), producing the plain RawEdge values domain/rules.ts judges.
- `cli.ts input validation (directory existence, --fail-on)` → Frameworks & Drivers layer, `packages/saturday-atlas/src/cli.ts` — The process entrypoint — the only layer permitted to parse argv, exit the process, and write files; validates input before any scan/ or domain/ code runs.

## Bounded Context

- **Owning Context**: Site Model Graph (Saturday Atlas)
- **Context Crossings**: Test Automation — the Saturday Framework conventions the scanner analyzes (BaseSite/BaseFlow/BasePage/BasePartial/BaseElement/BaseFilter)., Feature Delivery — the JSON output is the planned acceptance check for intake/golden-steps-through-site.md, and the contract that slice 3's CI wiring (atlas-ci) will consume.

## Stability Design

None

## Observability Design

None

## Layer Boundary Checks

- [PASS] domain/ (model.ts, rules.ts) must not import from the 'typescript' package — scan/ is the sole adapter layer for the TypeScript compiler API. — mcp__loom__dependencies_of/describe were not available this session (no loom graph MCP server registered); verified by reading domain/model.ts and domain/rules.ts directly — both import only from './model'.
- [PASS] scan/ must not import from report/ — the adapter layer does not depend on the presentation layer. — scanner.ts imports only from '../domain/model', '../domain/rules', and sibling scan/ modules; report/render.ts is imported only by cli.ts.
- [PASS] Only cli.ts (Frameworks & Drivers) writes files or sets the process exit code. — scanner.ts's reportSyntaxErrors() calls console.error for the one allowed exception — per-file syntax-error reporting that continues the scan rather than exiting — which is the NFR's required behavior, not a boundary violation.

## Anti-Pattern Check

- God Object: not found — ClassIndex and dependencies.ts each keep a single responsibility (declaration/alias resolution; edge-building); no class in scan/ approaches the 100-line Sandi Metz limit.
- Leaky Abstraction: not found — ClassIndex.resolve() returns an opaque id string; dependencies.ts never touches a ts.Symbol or ts.Declaration directly, so TypeChecker internals stay inside class-index.ts.
- Premature Generalization: not found — program.ts's CompilerHost implements exactly the methods symbol resolution needs (no emit, no full type-check) — scoped to this feature, not a general-purpose TS tooling layer.
- Shotgun Surgery: not found — The resolver change touched exactly the files the analyst's affectedComponents list predicted (class-index.ts, dependencies.ts, scanner.ts, program.ts, cli.ts) with no ripple into report/ or domain/.

## Fitness Functions

- **Class references resolve through the ts.Program TypeChecker, never by raw identifier-text match.**
  - **Verification**: Vitest: two same-named classes in different files resolve to two distinct nodes (tests/scanner.test.ts, tests/program.test.ts).
  - **Owner**: developer
- **An unknown --fail-on value exits 2 and a missing scan directory exits 2, both with no file written.**
  - **Verification**: Vitest/CLI test invoking cli.ts's main() with each bad input and asserting the exit code and that no output file exists (tests/cli.test.ts).
  - **Owner**: developer
- **The scanner does not follow a symlink that escapes the scanned root.**
  - **Verification**: Vitest test with a fixture symlink pointing outside the scan root, asserting the linked-to file's classes are absent from the Atlas (tests/source-files.test.ts).
  - **Owner**: developer
- **saturday-atlas scan apps/ye-olde-magic-shop completes in under 5 seconds.**
  - **Verification**: Measured manually by qa-engineer and recorded in qa-report.md; no CI timing gate exists yet since CI wiring is slice 3's scope (atlas-ci).
  - **Owner**: QA
- **domain/ never imports from the 'typescript' package — scan/ remains the one adapter layer depending on the compiler API.**
  - **Verification**: Verified this session by direct inspection of domain/model.ts and domain/rules.ts's imports (loom graph tools unavailable); recommend a dependency-cruiser rule for slice 3 (atlas-ci) to make this CI-enforced.
  - **Owner**: devops-engineer
- **A class declared in the scanned suite always carries a file-scoped id (class:<file>#<name>); only the fixed external base/core class set carries a bare-name id (class:<name>) — both ids are minted solely inside class-index.ts.**
  - **Verification**: Vitest: scanner.test.ts's same-name-collision case asserts two distinct ids for the colliding classes.
  - **Owner**: developer

## Refactoring Opportunities

None

## Developer Handoff Notes

- The implementation already in the working tree (scan/program.ts, class-index.ts's resolve()/idOf(), dependencies.ts's checker-backed lookups, cli.ts's two exit-2 validations, source-files.ts's escapesRoot()) matches every structural decision above — no further structural change is needed for this slice.
- Any future code touching node ids must branch on the isExternal flag or the file-scoped vs bare-name shape rather than assuming one id format; do not hand-build an id string outside class-index.ts's classId()/declaredClassId().
- Do not widen program.ts's module resolution to read a real tsconfig.json or touch node_modules — that would reopen the symlink-escape NFR and risks the <5s scan-time budget.

## Open Architectural Questions

- Should a future slice resolve a class re-exported through a bare package specifier (not a relative path), e.g. a monorepo workspace package import? Out of scope here — program.ts's resolveRelative always leaves a non-relative specifier unresolved, and no current acceptance criterion or fixture needs it.
- If a future smell or verdict rule ever needs real type information (not just symbol/declaration identity), program.ts's noLib:true/types:[] CompilerHost will need revisiting — flagging now so that decision isn't made silently inside a later slice.
