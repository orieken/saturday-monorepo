---
feature: "atlas-type-resolver"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/program.ts", "packages/saturday-atlas/tests/program.test.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/tests/source-files.test.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-a.element.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-b.element.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/index.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/kingdom-wiki.page.ts", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/scan/source-files.ts", "packages/saturday-atlas/src/scan/text-smells.ts", "packages/saturday-atlas/tests/scanner.test.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/flows/login.flow.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/legacy-promo.page.ts", "packages/saturday-atlas/fixtures/tangled-suite/lib/site/shop.site.ts"]
issue_refs: ["intake/atlas-type-resolver", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-type-resolver

## Files Created

- packages/saturday-atlas/src/scan/program.ts
- packages/saturday-atlas/tests/program.test.ts
- packages/saturday-atlas/tests/cli.test.ts
- packages/saturday-atlas/tests/source-files.test.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-a.element.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/badge-b.element.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/elements/index.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/kingdom-wiki.page.ts

## Files Modified

- packages/saturday-atlas/src/cli.ts
- packages/saturday-atlas/src/scan/class-index.ts
- packages/saturday-atlas/src/scan/dependencies.ts
- packages/saturday-atlas/src/scan/scanner.ts
- packages/saturday-atlas/src/scan/source-files.ts
- packages/saturday-atlas/src/scan/text-smells.ts
- packages/saturday-atlas/tests/scanner.test.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/flows/login.flow.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/legacy-promo.page.ts
- packages/saturday-atlas/fixtures/tangled-suite/lib/site/shop.site.ts

## Files Deleted

None

## Interface Design

- program.ts: buildProgram(files: SourceFile[]): { program: ts.Program; checker: ts.TypeChecker } — one Program/TypeChecker per scan, scoped to exactly the given file list
- program.ts: createHost(byPath): ts.CompilerHost — exported so its contract (getSourceFile/fileExists/readFile keyed off the same map, resolveModuleNames scoped to relative imports only) is directly testable
- class-index.ts: ClassIndex.resolve(node: ts.Identifier): string | undefined — checker-backed; replaces the old resolve(name: string) raw-text lookup
- class-index.ts: ClassIndex.idOf(declared: DeclaredClass): string — deterministic id for a declaration already in hand; no checker call
- class-index.ts: declaredClassId(filePath, name): string — new id scheme (`class:<file>#<name>`) for suite-declared classes; classId(name) keeps the bare scheme for saturday-core externals only
- dependencies.ts: SiteRegistry's byRegisteredName/byAccessor now store resolved node ids, not raw class-name text — resolution happens once at registration time via the checker
- cli.ts: `main` is now exported, and the top-level `process.exitCode = main(...)` call is guarded by an ESM entry-point check (`fileURLToPath(import.meta.url) === resolve(process.argv[1])`) so main() is callable in-process from tests without the module auto-running the real CLI

## Named Refactoring Log

- **Change Function Declaration** on `class-index.ts ClassIndex.resolve(name: string) -> resolve(node: ts.Identifier)` — Before: callers pre-extracted identifier text, so two same-named classes in different files were indistinguishable. After: the checker resolves the actual symbol/alias at that reference site.
- **Extract Function** on `scanner.ts buildAtlas -> new scan/program.ts (buildProgram/createHost)` — Program/TypeChecker construction and the CompilerHost are a distinct concern from orchestration; scanner.ts now just threads the result through.
- **Change Function Declaration** on `dependencies.ts typeName(type) -> typeReferenceId(type, index)` — Before: returned a bare type-annotation name string the caller then had to resolve separately. After: resolves through the checker and returns the id directly, removing a redundant second resolution step.
- **Introduce Parameter** on `dependencies.ts recordRegistration(node, registry) -> recordRegistration(node, registry, index)` — Needed the ClassIndex to resolve registerPage/registerFlow's class argument through the checker at registration time instead of storing its raw text.
- **Extract Function** on `cli.ts main() -> isDirectory(path)` — Named guard clause for the new directory-existence check, kept main() a flat sequence of early returns instead of nested conditionals.
- **Remove Dead Code** on `dependencies.ts recordAccessors's old `index.kindOf(target)` validation guard` — Now unnecessary: index.resolve()/idOf() already only return an id for a class the index recognizes, so the extra kindOf() check was redundant once the stored value became an id instead of an unresolved name.

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage) — resolve() vs idOf() are now two distinctly named operations instead of one overloaded resolve(name).
- [x] No function exceeds 30 LOC
- [x] Cyclomatic complexity < 7 on all new functions — All new functions are linear guard-clause chains; none branches more than 2-3 times.
- [x] No primitive obsession: domain concepts wrapped, not raw strings/ints — resolve()'s parameter is typed ts.Identifier (not ts.Node), so the type system itself enforces the real precondition every call site already satisfied.
- [x] No feature envy
- [x] No magic numbers or strings: all literals are named constants — Pre-existing GOD_PAGE_MEMBER_LIMIT/GOD_PAGE_LINE_LIMIT in rules.ts untouched; kingdom-wiki.page.ts fixture's method count is a literal fixture, not a magic number in source logic.
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — domain/ still imports nothing from scan/ or 'typescript'; all ts.Program/TypeChecker usage stays inside scan/, matching architecture-notes' layer-boundary checks.

## Simple Design Verification

- [x] Passes the tests — 50/50 tests green across 6 files; 98.99% statement / 99.35% line coverage package-wide.
- [x] Reveals intention — Renamed/split resolve(name) into resolve(node) + idOf(declared); renamed typeName() to typeReferenceId() to reflect it now returns a resolved id, not a bare name.
- [x] No duplication — Deduplicated: resolveRegistered/accessorTargetId collapsed to a plain map read since resolution now happens once at registration time instead of being re-resolved at every lookup call site.
- [x] Fewest elements — Removed the now-redundant kindOf() validation guard in recordAccessors once index.resolve() itself guarantees validity.

## Key Decisions

- program.ts's CompilerHost never calls ts.createSourceFile — getSourceFile/fileExists/readFile all key off the same in-memory file map source-files.ts already built.: performance-engineer's blocking gate: a bare ts.createProgram(rootNames, options) would silently re-read and re-parse every file a second time, which would have made the measured <5s result meaningless. Proven by tests/program.test.ts's object-identity assertion (program.getSourceFile() returns the exact same AST object).
- Implemented a custom resolveModuleNames instead of relying on ts's default Node/Classic resolution algorithm.: A bare specifier (e.g. '@orieken/saturday-core') must never touch real node_modules/disk — keeping the checker's universe exactly the scanned file list is what makes the symlink-escape rule meaningful (architecture-notes Decision 1). This also made the existing in-memory, no-real-file-on-disk test fixtures in scanner.test.ts (synthetic paths like '/suite', 'lib/x.page.ts') work unchanged, since resolution never touches the filesystem.
- Class node identity: `class:<name>` stays for saturday-core externals; suite-declared classes get `class:<file>#<name>`. Resolution is split into two methods: resolve(node) for a fresh reference, idOf(declared) for a DeclaredClass already in hand.: A same-name-keyed ClassIndex.declared map would have silently dropped one of two same-named declared classes before resolve() ever ran. The resolve()/idOf() split also means every call site that already holds a DeclaredClass (classEdges, importsOfTests, text-smells.ts) never needs the checker at all — only genuinely fresh reference nodes do.
- ClassIndex.kindOf()'s custom-base-class inheritance walk stays name-keyed (a separate declaredByName map, last-write-wins on collision) rather than checker-resolved.: Architecture-notes scoped the checker rework to resolve()'s call sites in dependencies.ts, not to kindOf()'s layer-classification walk. No acceptance criterion or fixture exercises a name collision between custom (non-framework) intermediate base classes, so narrowing the fix to resolve()/idOf() avoided scope creep; documented as a known limitation below.
- Exported cli.ts's main() and guarded the top-level `process.exitCode = main(...)` call with an ESM entry-point check.: The exit-code fitness functions (missing directory, unknown --fail-on) needed main() callable in-process from Vitest with controlled argv, without the module auto-running the real CLI against vitest's own process.argv on import.

## Deviations from Analysis

- ClassIndex.kindOf()'s inheritance walk for custom (non-framework) base classes: Remains bare-name-keyed, not checker-resolved — if two custom intermediate base classes (not BasePage/BaseSite/etc.) shared a name, kindOf's layer classification could pick the wrong one. This is the same behavior the old code already had for this narrow path; architecture-notes only scoped the checker rework to resolve()'s dependencies.ts call sites, and no acceptance criterion exercises this scenario.
- README.md update (remove 'Prototype' caveat, document --fail-on/exit codes) and docs/features/ persistence: Explicitly assigned to tech-writer in analysis.md's Tech Writer Tasks; not touched here per my own agent contract ('Do NOT update documentation files').

## Dependencies Added

None

## Notes for QA

- tests/scanner.test.ts gained a 'resolution' describe block covering the four Resolution acceptance criteria (same-name collision, aliased import, barrel re-export, getPage-by-registered-name) against new fixtures (badge-a/badge-b elements, elements/index.ts barrel, kingdom-wiki.page.ts). This is a first pass satisfying my own coverage/mutation obligations — your task list calls for deepening it further (e.g. a case combining aliasing with a barrel re-export in one hop).
- CLI exit-code tests (tests/cli.test.ts) call the exported main() in-process against temp directories. Recommend also exercising the built dist/cli.js binary end-to-end per your own task list.
- Syntax-error-file handling is tested via an in-memory fixture (console.error spy in scanner.test.ts) rather than a committed broken .ts file in fixtures/tangled-suite, since a real broken file there would trip up editor/formatter tooling that walks the fixture tree.
- Symlink-escape behavior (tests/source-files.test.ts) uses dynamically created temp directories rather than a committed git symlink, since a symlink pointing outside the repo doesn't travel with the repo across machines.
- Measured scan time against apps/ye-olde-magic-shop: ~0.28-0.30s wall clock over three runs (well under the 5s budget) — please re-measure and record this officially in qa-report.md per Developer Task 11 / QA Task 6.
- Developer Task 10 (confirm the HTML template embeds no source line beyond each finding's snippet): confirmed by reading report/template.ts's finding-rendering section — only finding.snippet is rendered, unaffected by the resolver change. No code change was needed.

## Notes for DevOps

None
