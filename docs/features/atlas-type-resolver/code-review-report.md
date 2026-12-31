---
feature: "atlas-type-resolver"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/source-files.ts", "packages/saturday-atlas/src/scan/class-index.ts"]
issue_refs: ["intake/atlas-type-resolver", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-type-resolver

## Overall Status

**APPROVED**

## Design Narrative

The scanner now builds exactly one ts.Program/TypeChecker per scan, scoped to the explicit scanned file list via a disk-free CompilerHost (program.ts), and threads that checker through ClassIndex and dependencies.ts so every reference resolves via checker.getSymbolAtLocation/getAliasedSymbol instead of raw identifier-text matching. Declared-class node identity moved from class:<name> to class:<file>#<name> so same-named classes in different files coexist as distinct nodes, cli.ts gained two early-return exit-2 guards ahead of any write, and source-files.ts gained an lstat/realpath symlink-escape guard in the directory walk. Behaviour change: yes - node identity, resolution semantics for aliases/barrels/same-name collisions, and CLI exit codes for two previously-silent failure modes all change observably.

## Design Score

- **Clarity** 5/5
- **Cohesion** 4/5
- **Coupling** 4/5
- **Craft** 5/5

## Security Surface

- Symlink-escape guard in source-files.ts (lstatSync + realpathSync comparison against the scanned root's realpath), verified with real temp-directory symlinks in source-files.test.ts; a dangling/broken symlink inside the scanned tree throws ENOENT uncaught instead of being skipped - fails closed by crashing rather than disclosing, a robustness gap not a security regression (see findings).
- program.ts's CompilerHost resolves only relative specifiers against the explicit in-memory file map (resolveRelative returns undefined for any non-relative specifier); a bare package specifier can never pull the TypeChecker's universe outside the scanned root via node_modules, and noLib:true/no tsconfig lookup closes the same door for lib.d.ts and 'extends' chains - keeping the symlink rule meaningful end to end.

## Performance Surface

- One ts.Program/TypeChecker per scan, not per file or per resolve() call - confirmed by reading scanner.ts/program.ts, and by program.test.ts's object-identity assertion that program.getSourceFile() returns the exact same AST object source-files.ts already parsed (no re-parse).
- scanner.test.ts's own performance-budget test scans apps/ye-olde-magic-shop and asserts under the 5s NFR; QA independently measured ~0.28-0.30s wall clock across repeated runs, well inside budget.

## Test Design Review

- tests/program.test.ts (4 buildProgram + 2 createHost cases) - YES: asserts exact root file set, AST object-identity, real checker alias resolution to the declaring file, and that an out-of-scope relative import stays unresolved; would fail if buildProgram/createHost reverted to reading disk or widened resolution.
- tests/cli.test.ts (9 cases) - YES: asserts real process exit codes and real file-existence via existsSync against temp directories through the exported main(); would fail if either exit-2 guard were removed, reordered after a write, or if --fail-on severity matching regressed.
- tests/source-files.test.ts (3 cases) - YES: uses real symlinkSync against real temp directories and asserts the resulting file list; the escaping-symlink case and the stays-inside case both exercise real filesystem paths, not mocks.
- tests/scanner.test.ts 'resolution' describe block (4 cases) - YES: the same-name-collision case asserts two distinct node ids AND that each page's edge targets only its own file's BadgeElement; the aliased-import case asserts the edge's 'to' targets the aliased class's id, not the alias name; the barrel case asserts the resolved node's file is the declaring file, not the barrel; each would fail under the pre-fix name-matching resolver.
- tests/scanner.test.ts syntax-error case - YES: uses a real console.error spy and a genuinely malformed fixture (unclosed function body), asserting both the stderr message content and that the sibling valid file's class still appears in the output.
- tests/scanner.test.ts SMELL_TABLE it.each block plus the 'covers every smell' case, including the new god-page row against kingdom-wiki.page.ts - YES: asserts exact severity/file/line per rule against the tangled fixture and that the produced rule set equals the table's key set exactly; would fail if godPageFindings, the member-count threshold, or any other smell rule broke or silently stopped firing.
- tests/scanner.test.ts 'carries no fixture source line beyond the lines the findings snippets quote' - YES: asserts literal non-snippet source lines (including a line from the new god-page fixture) are absent from the rendered HTML; would fail if the resolver change caused the template to leak an unrelated source line.

## Verification of Developer Self-Review

- 'No function exceeds 30 LOC' / 'complexity < 7' - confirmed by reading every new/changed function in program.ts, class-index.ts, dependencies.ts, cli.ts: all are linear guard-clause chains, longest (buildProgram) is ~8 lines.
- 'Dependency direction verified: domain/ imports nothing from scan/ or typescript' - confirmed directly: domain/model.ts and domain/rules.ts import only from './model', neither imports 'typescript' nor any scan/ module.
- 'Passes the tests' - could not be independently re-run this session: vitest fails in this worktree because only Linux @rollup/rollup-* native binaries are installed (no darwin-arm64 one), a pre-existing node_modules/platform mismatch unrelated to this diff. Relying on QA's recorded run (qa-report.md: 68 passed, 0 failed, 99.0% package-wide statement coverage, 96.0% on dependencies.ts, all above the 85%-on-changed-lines floor) plus my own line-by-line reading of every test file.
- 'No magic numbers or strings' - GOD_PAGE_MEMBER_LIMIT/GOD_PAGE_LINE_LIMIT are pre-existing named constants in rules.ts, untouched by this diff; holds.

## Feedback for the Developer

### 1. Guard Clause (defensive) (non-blocking)
- **File**: `packages/saturday-atlas/src/scan/source-files.ts`
- **Smell**: escapesRoot calls realpathSync(absolute) on any symbolic link without handling a dangling/broken link; a stale symlink inside the scanned directory throws ENOENT uncaught and crashes the whole scan instead of being skipped.
- **Instruction**: Wrap the realpathSync(absolute) call in escapesRoot with a try/catch that treats an unresolvable symlink target the same as an escaping one - skip it, don't follow it, don't throw. Non-blocking: carried over unaddressed from the prior review of this same diff; no acceptance criterion exercises a dangling symlink.
### 2. Extract Class (deferred) (non-blocking)
- **File**: `packages/saturday-atlas/src/scan/class-index.ts`
- **Smell**: ClassIndex carries four responsibilities (declared-class collection, name-keyed inheritance-walk kind resolution, checker-backed symbol resolution, AtlasNode materialization); architecture-notes already flagged this as a God Object trend and explicitly deferred the split for this slice.
- **Instruction**: No action required this slice. Extract kindOf()'s inheritance walk into its own module once the class exceeds the ~100-line Sandi Metz ceiling (currently under it).
