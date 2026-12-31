---
feature: "atlas-type-resolver"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: ["packages/saturday-atlas/src/scan/program.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/scan/source-files.ts", "packages/saturday-atlas/src/cli.ts"]
issue_refs: ["intake/atlas-type-resolver", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Performance Report: atlas-type-resolver

## Scope Reviewed

`analysis.md`'s non-functional requirement that `saturday-atlas scan apps/ye-olde-magic-shop` complete
in under 5 seconds, and `architecture-notes.md`'s structural decisions for building a `ts.Program` and
threading its `TypeChecker` through `class-index.ts`, `dependencies.ts`, and `scanner.ts`. This tool has
no network calls, no database, and no HTTP endpoints — the "network call" and "database query" framing
in this agent's governing principles maps onto this feature's actual hot path: **file I/O and TypeScript
parsing against the scanned directory.**

Re-entry note: this is a third pass through this gate. Both `analysis.md` and `architecture-notes.md`
record that this run re-entered their stages solely because of a re-claim caused by pre-ship
infrastructure failures (ui-suite exit 3 — Docker not running; then exit 1 — a Chrome crash from two
orders running the UI suite at once), with the request, spec digest, and scope unchanged. I checked the
six implementation files this report depends on
(`program.ts`, `class-index.ts`, `dependencies.ts`, `scanner.ts`, `source-files.ts`, `cli.ts`) against
their modification timestamps and confirmed none has changed since the prior performance pass recorded
in this file's history — the working tree is byte-for-byte the same implementation already reviewed.
`qa-report.md` is also unchanged and still records the same measured scan time. This pass therefore
re-verifies the prior Critical finding's resolution still holds and confirms nothing new was introduced
by the re-claim; it is not a re-review of new code.

## Resolved: The Double-Parse Risk From the Prior Pass Is Fixed

The earliest pass blocked on `ts.createProgram` reading and re-parsing every file a second time unless
given a custom `ts.CompilerHost`. `program.ts` (lines 27-51) implements exactly the required correction:
`createHost()` serves each file's already-parsed `SourceFile.ast` from `getSourceFile`, its already-read
text from `readFile`, and resolves relative imports only against the explicit scanned-file map via
`resolveModuleNames` — no path reaches disk or `ts.createSourceFile` a second time, and no import can
resolve outside the scanned file list (consistent with the symlink-escape rule's intent). `noLib: true`
plus `types: []` in `COMPILER_OPTIONS` means the default lib is never actually fetched either. This
closes the Critical finding from the earliest pass. No gate remains on this item, and no change since
the last pass reopens it.

**Fitness function status**: unchanged from the prior pass. The fitness function proposed earlier
("`ts.createSourceFile` is invoked at most once per scanned file per scan") remains implicitly satisfied
by construction — the host never calls it — but still has no Vitest spy asserting it as a regression
guard. Still non-blocking: recommend `qa-engineer` add one spy-based test in `scan/program.test.ts` so a
future change to `createHost` that silently drops a case (e.g. forgets `readFile`) fails loudly instead
of only showing up as a slower scan.

## Idempotency on Mutations

Not applicable in the form this principle is normally checked. `saturday-atlas scan` is a local CLI
invocation, not a network-facing mutation endpoint. The one mutation surface is `cli.ts`'s file write,
which overwrites the same `--out`/`--json` path with the same content on a repeat run with the same
inputs — already idempotent. No change needed, and no change occurred.

## Strict Timeouts

Not applicable. Every operation is synchronous local file I/O and in-memory AST/TypeChecker work; there
is no unbounded wait to bound. If a future slice adds a remote call, it MUST carry an explicit timeout
per `shared/rules/architecture-guardrails.md` #5 — out of scope here.

## Prevent N+1 Queries

No gating N+1 pattern remains. The two previously-flagged, non-blocking observations are still present
in the code exactly as before (confirmed by timestamp — these files have not been touched since) and
remain non-blocking given the measured runtime below:

- `ClassIndex.modelClasses()` (`class-index.ts:41-43`) rebuilds a filtered array on every call.
  `scanner.ts`'s `buildAtlas` calls it three times directly (lines 27, 29, 30), and `importsOfTests`
  calls `index.classesIn(file)` — itself calling `modelClasses()` — once per non-test file. Bounded by
  declared-class count, not unbounded; still an opportunistic memoization candidate, not a required fix.
- `dependencies.ts`'s `walk()` traverses a class's declaration once in `classEdges` (per member) and
  again in `registeredElements` (per model class, called from `scanner.ts:27`) — two passes over the
  same subtree per class, not repeated per lookup. Correct shape, not an N+1.

Neither item threatens the budget: see Verdict below for the measured number.

## Caching Strategies

Not applicable. `scan` is a one-shot batch command that must read the current on-disk state on every
invocation — the symlink-escape rule and the syntax-error-per-file rule both depend on this. No caching
strategy is warranted.

## Database / Query Layer

Not applicable. This feature has no database.

## Verdict

**Gate: PASS.** The Critical finding from the earliest pass (double-parse risk in `ts.Program`
construction) remains resolved in the implementation via `program.ts`'s custom `CompilerHost`, and
nothing in this re-claimed run's `analysis.md`/`architecture-notes.md` changes that design. `qa-report.md`
still records a measured scan time of apps/ye-olde-magic-shop at **~0.28-0.30s wall clock across
repeated runs**, against the 5-second budget — roughly 17x headroom, measured against the corrected
single-parse implementation. Decision 4's single Program/TypeChecker per scan, the symlink-check
overhead, and the `getSyntacticDiagnostics`-based syntax-error handling are all implemented as designed
and remain negligible against the budget. Since the source files this report depends on carry
modification timestamps from before the earlier pass and the re-claim's own notes confirm scope is
unchanged, there is no new performance surface to review.

## Handoff to Developer

- No blocking work remains from this pass. No code changed since the prior pass, so no new
  developer action is triggered by this review.
- Optional, non-blocking (carried forward, not new): memoize `ClassIndex.modelClasses()`'s filtered
  result (invalidate on construction only — the set of declared classes with a node is fixed per
  `ClassIndex` instance) to collapse the repeated re-filter `scanner.ts` and `importsOfTests` trigger.
  Pick up opportunistically if `class-index.ts` is touched again, not as a reason to reopen this slice.
- Recommend `qa-engineer` add a spy-based test asserting `ts.createSourceFile` (or the host's
  `getSourceFile`) is never invoked a second time per scanned file, so a future edit to `program.ts`'s
  host that regresses this is caught by the suite rather than by a slower scan time noticed later.