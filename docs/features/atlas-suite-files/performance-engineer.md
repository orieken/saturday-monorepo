# Performance Report: atlas-suite-files

---
feature: "atlas-suite-files"
bounded_context: "Saturday Atlas (Site Model Graph)"
reviewed_artifacts: ["analysis.md", "architecture-notes.md"]
gate_decision: "PASS"
---

## Summary

This slice is a static-analysis CLI change (file walk, TypeScript `Program`/checker resolution, and
in-memory graph construction) with no HTTP endpoints, no database, and — per the spec's own security
constraint — no network calls during a scan. The classic web-service risk categories (idempotent
mutations, per-call network timeouts) do not apply here. The macro-architectural risks that do apply
are algorithmic-complexity regressions against the explicit CI budget (`apps/ye-olde-magic-shop` and
each benchmark suite MUST scan in under 5s) introduced by the new `ClassIndex` exclusion logic and the
new checker-based instance-export resolution. Two findings below are gating; the rest are advisory.

## Idempotency on Mutations

Not applicable. Atlas has no POST/PUT/DELETE surface and performs no writes to external systems during
a scan — it reads a target suite's source tree (read-only, per the trust-boundary constraint that no
scanned code executes) and writes its own JSON/HTML report and `benchmarks/RESULTS.md` as local,
re-runnable build output. Re-running a scan against unchanged input is naturally idempotent: the same
source tree produces the same graph. No idempotency key or retry-safety design is required for this
slice.

## Strict Timeouts

Not applicable. The spec confirms Atlas makes no network call while scanning, and this slice adds none
(`program.ts`'s changes are local compiler-API configuration, not I/O). The only external-process
dependency is the TypeScript compiler API operating in-process over local files. No timeout wrapper is
needed because there is no blocking call that can hang on a remote peer.

## N+1 / Algorithmic Complexity Analysis (the macro-architectural equivalent here)

**Finding 1 — GATING: base-class exclusion must not be a nested-loop scan.**
Structural Decision #3 in `architecture-notes.md` defines a base class as one where "2+ other
locally-declared, non-excluded classes directly extend it ... and resolve to the same layer." The
naive implementation of this check — for each declared class, loop over every other declared class and
compare `extendsName` — is O(n²) in the number of classes in the suite. `apps/ye-olde-magic-shop` and
the benchmark suites are small today, so this would likely still pass the 5s budget now, but it is
exactly the kind of "loop containing repeated lookups" this review exists to catch before it compounds
with later slices (`atlas-non-class-nodes`, `atlas-candidate-pages` are already flagged in
architecture-notes.md as likely to touch this same method again). **Require**: build a single O(n)
pass first — a `Map<extendsName, count>` (or `Map<DeclaredClass, DeclaredClass[]>` of subclasses) — then
a second O(n) pass to decide exclusion per class by map lookup, exactly mirroring the "resolve layers →
determine exclusions → create nodes" three-pass structure already chosen. This is not a new
abstraction, only a requirement on how pass 2 is implemented inside it.

**Finding 2 — ADVISORY: instance-export resolution is a natural hot path and should be memoized.**
Task 8 (`class-index.ts`'s `declaredClassAt`) resolves an instance export (`export default new
LoginPage()` / `export const loginPage = new LoginPage()`) through the checker per reference. Instance
exports are a high-read, low-write shape by construction: a shared page-object instance is typically
declared once and referenced from every spec file that exercises that page — the exact "hot path" this
agent's Caching Strategies principle is meant to catch. Without memoization, a suite with M spec files
referencing the same exported instance pays the full checker-resolution walk M times for one
immutable answer. Recommend a `Map<ts.Symbol, DeclaredClass | undefined>` cache inside `ClassIndex`,
keyed on the resolved symbol, populated on first resolution and reused on every subsequent reference
to the same instance. This is in-memory, scoped to a single scan (no cross-run invalidation concerns),
and costs one field and one cache check — not a new component.

**Not flagged (in scope, but fine as specified):** `resolveRelative`'s extended candidate list
(`.ts`/`.js`/`.mjs`/`.cjs`/`index.js`) tried per relative import is a bounded constant-factor cost per
import, not an N+1 shape — this is the kind of micro-optimization this review deliberately does not
gate on. The three-pass `ClassIndex` restructuring itself (layers → exclusions → nodes) is three O(n)
passes, which is the correct shape as long as Finding 1's pass-2 lookup is also O(n).

## Caching Strategies

The one hot path identified is the instance-export resolution in Finding 2 above; no other hot path
exists in this slice — a scan is a single-pass, single-run operation with no repeated reads of the same
data across runs, so no cross-run cache (Redis, disk cache, etc.) is warranted. Do not introduce one;
an in-memory, scan-scoped map is the correct and sufficient shape here.

## Other Reliability Concerns

`scanner.ts`'s guard for the now-possible missing `AtlasNode` (Task 11, a base class or test-file class
that calls `registerElement(...)`) is a correctness fix, not a performance one, but it sits on the
same hot path as every other file's element registration — confirm the guard is a cheap `if (!node)
continue`/`return` rather than a try/catch around the registration call. A `try`/`catch` used for
ordinary control flow here would be both a performance anti-pattern (exception-based control flow in a
per-file loop) and contrary to this framework's error-handling conventions.

## Fitness Functions Required Before Developer Proceeds

- **No O(n²) scan over declared classes for base-class exclusion.** Verification: a unit test in
  `class-index.test.ts` asserting exclusion-pass behavior on a synthetic suite sized to make an O(n²)
  implementation observably slower (e.g., 500 synthetic classes in one layer) is optional; the binding
  check is a code-review read of the exclusion-pass implementation confirming it is map-lookup-based,
  not nested-loop-based. **Owner**: code-reviewer, gated on this report.
- **`apps/ye-olde-magic-shop` and each benchmark suite scan stays under 5s in CI**, per the NFR already
  captured in `analysis.md` and `architecture-notes.md`. No CI timing assertion exists yet for this —
  this report does not add one (out of this slice's scope per the analyst's Out of Scope section), but
  flags it as unverified until devops-engineer or a future slice wires a timing fitness function.
  **Owner**: devops-engineer (pre-existing, unchanged by this report).

## Gate Decision

**PASS, conditioned on Finding 1.** The architecture as designed is structurally sound — no idempotency
gap, no missing timeout, no network call, and the three-pass `ClassIndex` restructuring is the right
shape. The developer MUST implement the base-class exclusion count as a single O(n) map-build pass, not
a nested loop over declared classes, before this is considered complete; code-reviewer should re-check
this specifically since no CI fitness function currently catches an O(n²) regression automatically.
Finding 2 (instance-export memoization) is advisory, not gating — current suite sizes make it unlikely
to blow the 5s budget today, but it is the first place to look if `tangled-suite` or `wdio-getters`
scan time regresses after this lands.