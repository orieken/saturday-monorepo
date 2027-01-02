# Performance & Reliability Report: atlas-presets

## Scope and Context

Saturday Atlas is a one-shot CLI static-analysis tool: it scans a TypeScript/JavaScript suite on local disk, builds an in-memory graph, and exits. There is no database, no API endpoint, no persistent server process, and — per the architecture's own trust-boundary fitness function — this feature introduces **no network calls** (`schema.ts`/`matchers.ts` are required to contain none of `fetch(`, `node:net`, `node:http`). That rules out the two risks this review would normally spend the most time on in a service context. The review below maps the four governing principles onto what actually exists here: one local file write (`init`), zero network/DB calls, a new per-class rule-evaluation loop, and a hard `<100ms` NFR gate that `analysis.md` and `architecture-notes.md` already both name explicitly.

## Idempotency on Mutations

The only state-mutating operation this feature adds is `saturday-atlas init <dir>`, which writes `atlas.config.json` once.

- **Already addressed by architecture**: decision 7 (`init.ts`) checks file existence *before* any write and performs exactly one `writeFileSync`, never a truncating open. Re-running `init` against a directory that already has a config exits 2 and leaves the existing file byte-for-byte unchanged. A retried `init` call (e.g., a CI step re-run after a timeout) cannot produce a partial or duplicate write — this is the correct idempotent shape for a local mutating command, equivalent in spirit to an idempotency key on a mutating POST.
- `scan` itself is a pure read — no state mutation, so idempotency doesn't apply to it beyond "same inputs, same output," which is already the subject of the regression fitness function on `fixtures/tangled-suite`.
- No risk identified here. No action needed for the developer beyond what architecture already specified.

## Strict Timeouts

No network calls and no database calls exist in this feature's scope, so there is no literal "set a timeout on this HTTP/DB call" action to take. The analogous risk in a pure-computation CLI is **unbounded local work with no circuit breaker** — and one concrete version of that risk exists here:

- **Glob matching against adversarial input.** `atlas.config.json` is explicitly named in `analysis.md` as untrusted, trust-boundary-crossing input. `matchers.ts` hand-rolls `*`/`**` matching specifically to avoid ReDoS from a regex engine — a correct call — but a *naive recursive* `**`-segment matcher (try every split point, backtrack) can still be exponential in the number of `**` segments and path depth even without a regex engine involved. A config with several `**` segments matched against a deeply nested path is the "evil regex" of hand-rolled globbing.
  - **Action for developer**: implement segment-wise `**` matching iteratively with memoization (or the standard two-pointer/backtracking-with-visited-states technique), not naive recursion with no cap. Add a test case with multiple consecutive `**` segments against a deep path and assert it completes in bounded time — this is the glob-matcher equivalent of a timeout test and should sit alongside the existing `<100ms` timing assertion already planned in QA task 6.
- No other unbounded-work paths exist: AST walking (`walk`/`callNamed`) is already-exercised, bounded-by-file-count code reused from the existing scanner, not new surface this feature introduces.

## Prevent N+1 Queries

There is no database, so there is no literal N+1 query. The structurally equivalent risk — **repeating expensive setup work once per item instead of once per batch** — was already identified and closed by the architect:

- **Already addressed**: structural decision 10/11 (`scanner.ts` builds the `LayerMap` exactly once per `buildAtlas()` call, not once per class) is precisely the N+1-shaped bug this principle exists to catch, and the architecture notes name the `<100ms` NFR as the reason. Good catch upstream — nothing further to add here.
- **Residual shape worth naming explicitly for the developer**: `LayerMap.resolve()` still runs, per class, a linear scan over `layers` rules → preset rules → default rule until first match (`O(classes × rules)` total). This is **not** N+1 in the forbidden sense (the rule list itself is built once, not re-fetched or re-parsed per class) — it's the correct, expected shape for a first-match-wins rule engine. It only becomes a real risk if the number of `layers` rules in `atlas.config.json` is attacker-controlled and unbounded (e.g., a 50,000-rule config). Given the config file is explicitly untrusted input crossing a trust boundary, flag this as worth a sanity bound.
  - **Action for developer (non-blocking)**: no need to engineer a general solution — a simple upper bound on the number of `layers` rules `schema.ts` accepts (rejecting with the same exit-2/named-field pattern used for other schema violations) closes this cheaply and is consistent with treating the file as untrusted data rather than trusted code.

## Caching Strategies

There is no "hot path" in the traditional sense — Atlas is a single-invocation CLI, not a long-running service with repeated reads of the same hot data. The caching question collapses to one thing: don't redo expensive work *within* a single scan.

- **Already covered**: the `LayerMap` is built once per `buildAtlas()` call (not per class, not per file) — this *is* the caching strategy this feature needs, and it's already specified in architecture-notes.md decision 10/11.
- No additional caching is warranted. Introducing a cross-run cache (e.g., persisting resolved layer assignments to disk between CLI invocations) would be premature generalization for a tool whose own NFR budget (`<100ms` added) is already satisfied by in-memory single-pass construction — do not add one.

## Verdict

**No critical risks identified.** The two macro-architectural risks this feature could plausibly have introduced — repeated per-item setup work (N+1-shaped) and a missing idempotency guarantee on the one mutating operation — were both already identified and correctly closed by the architect's structural decisions before this review started. The one net-new finding is the glob-matcher backtracking risk under adversarial `atlas.config.json` input, which is a **should-fix-before-merge** item, not a hard gate: it's a bounded-scope fix (iterative/memoized segment matching plus one test case) that fits inside the developer's existing `matchers.ts` task, not a structural rework.

**Developer may proceed.** Carry two items into implementation:
1. `matchers.ts`'s `**`-segment matching must be iterative/memoized, not naive recursive backtracking — add a multi-`**`-segment-against-deep-path test proving bounded-time completion.
2. `schema.ts` should cap the number of `layers` rules it accepts from `atlas.config.json`, consistent with treating the file as untrusted data at the trust boundary.