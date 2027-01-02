---
feature: "saturday-cli-plugins"
bounded_context: "Saturday CLI (Plugin Runtime)"
reviewed_artifacts: ["analysis.md", "architecture-notes.md"]
stage: "performance-review"
gate_status: "PASS_WITH_REQUIRED_CHANGES"
---

# Performance Report: saturday-cli-plugins

## Summary

This is a single-process, locally invoked CLI with no network calls and no database in slice 1.
Most of the risks this review exists to catch (unbounded retries, missing network timeouts, N+1
database queries) do not apply in their literal form. The architecture already gets the two risks
that *do* apply mostly right: the `__metadata` handshake has an explicit 2s timeout and a 64 KiB
read cap (`internal/metadata`, architecture-notes.md decision 6), and the unconstrained plugin run
(decision 5) deliberately carries no CLI-imposed timeout — correctly, since that path is the user's
own long-running command, not an internal call the CLI makes for itself.

One risk is still not addressed by either `analysis.md` or `architecture-notes.md`: **fetching
`__metadata` from every installed plugin for `saturday help` and `plugin list` is a loop around a
subprocess call that carries its own 2s timeout — the CLI-native equivalent of the N+1 query
pattern this role exists to catch.** That is this report's one required change before the developer
proceeds; see below.

## Idempotency Review

`plugin add`/`plugin remove` are the only state-mutating operations in slice 1, and they are local
filesystem writes a human triggers directly — not a network client that can retry a POST. The
idempotency principle (guard against double-effect from retries) doesn't transfer literally, but
the design lands in the right place for the risk that *does* exist here:

- `plugin add` against an already-registered name fails closed (exit 2, nothing written) unless
  `--force` is passed — analysis.md AC, architecture-notes.md decision 7/Fail Fast entry. An
  accidental second `plugin add` cannot silently clobber a working registry entry.
- The write path (temp file + rename, directory 0700 before file 0600, decision 8) means a failed
  or interrupted write can never leave `plugins.json` partially written. A process killed mid-write
  — the nearest analog to a retried request arriving twice — cannot corrupt state.

No changes required here.

## Timeout Review

- `internal/metadata`'s `<path> __metadata` call is the only subprocess invocation the CLI makes
  *for itself*, bounded by `context.WithTimeout` at 2s (architecture-notes.md decision 6). Correct.
- The dispatched plugin run (`internal/dispatch`, decision 5) deliberately has no timeout. This is
  correct, not an oversight — the NFRs explicitly forbid imposing one here, since the process being
  run is the user's own chosen command. A timeout on this path would silently kill a legitimate
  long-running plugin.
- No other network or subprocess call exists in slice 1 (network plugin installs are out of scope).

No changes required here.

## N+1 / Batched-Call Review

**Finding (required change).** `saturday help` and `plugin list` both need per-plugin metadata
(analysis.md AC: "`saturday help` MUST list... every plugin's description"; "`plugin list` MUST
print every plugin with its source... version and description"). The slice-1 `doctor` command is
out of scope for this — it only prints the two-line "doctor is not available yet" stub and never
calls `internal/metadata`, so it does not carry this risk. Neither `analysis.md` nor
`architecture-notes.md` states whether the `help`/`plugin-list` per-plugin handshakes run
sequentially or concurrently when more than one plugin is installed.

A loop that invokes `internal/metadata.Fetch` once per plugin, each with its own 2s timeout, is the
subprocess-exec equivalent of an N+1 query: the AC already establishes that a single unresponsive
plugin can legitimately consume the full 2s (it's listed as `no metadata`, not treated as an
error). With even three or four slow/unresponsive plugins installed, a **sequential** loop makes
`saturday help` or `saturday plugin list` take up to N × 2s — multiple seconds for a command whose
entire purpose is a fast local listing. That materially undermines the CLI's own UX expectations
(dispatch overhead itself is budgeted at <50ms).

**Required change**: the `help` and `plugin-list` code paths in `internal/dispatch` MUST fetch
metadata for all discovered plugins concurrently with bounded parallelism (e.g. `golang.org/x/sync
/errgroup`, already a pinned dependency per architecture-notes.md's Developer Handoff Notes, or a
fixed-size worker pool), never a sequential `for` loop. This keeps the worst case at ~2s (one
handshake's timeout) regardless of installed-plugin count, instead of ~2s × count. The per-call 2s
timeout and 64 KiB cap (decision 6) already bound each individual fetch correctly — this finding is
about the *aggregation* strategy across plugins, not about any single call.

**Fitness function to add**: a Go test asserting that fetching metadata for N fake plugins, each
configured to sleep 2s, completes in close to 2s total (not N × 2s) — e.g. asserting wall-clock time
stays under `2.5s` regardless of N. Owner: Developer, verified alongside the existing
`internal/metadata` timeout/cap tests (analysis.md QA task 2 already covers metadata edge cases —
this is one more case in the same set).

No database, ORM, or persistent-store N+1 risk exists elsewhere — `internal/registry`'s
`plugins.json` is one small file read once per invocation (decisions 7/8), and PATH discovery is a
bounded directory scan, not a per-plugin query.

## Caching Strategy Review

This is a one-shot CLI process, not a long-lived service — there is no "hot path" in the
Redis/CDN/in-memory-cache sense this principle targets, because the process exits after one
command; there is no second request to benefit from a warm cache. The relevant translation of this
principle here is **avoid redundant subprocess spawns within a single invocation**, which is fully
covered by the N+1 finding above: fetch each plugin's metadata once per invocation (via the required
concurrent fetch), not once per place it's displayed. No persistent caching layer is needed or
appropriate for slice 1; caching metadata across invocations (e.g. in a file) would risk serving
stale `version`/`description` after a plugin binary changes, which the spec doesn't ask for and
which architecture-notes.md correctly does not introduce.

No changes required here.

## Required Reliability Structures

No `CircuitBreaker` or `ExponentialBackoffStrategy` is needed in slice 1: there is no retried
network call anywhere in this feature. The `__metadata` handshake fails once, fast, after its 2s
timeout, and per the spec it should not retry — a non-responding plugin is a normal, expected
outcome classified as `no metadata`, not a transient fault to recover from. The "fail once, classify,
continue" behavior already specified is the correct shape; retry/backoff around it would be the
wrong tool for this failure mode.

One informational note, not a required change: architecture-notes.md's decision on the dispatch-
overhead benchmark (go test -bench=. run in CI as a non-gating, human-read step rather than a hard
threshold) is an architect judgment call with its rationale and trade-off already stated explicitly
in that artifact. This review doesn't dispute that call — CI benchmark noise is a real concern — but
flags it for DevOps/QA attention: the <50ms NFR has no automated enforcement in slice 1, only a
human reading benchmark output, so a real regression could land unnoticed until a noise baseline
exists.

## Gate Decision

**PASS, with one required change before the developer proceeds**: the `help`/`plugin-list`
metadata-fetch loop MUST use bounded concurrency rather than sequential per-plugin fetches, per the
N+1 finding above. Everything else reviewed — idempotency posture on `plugin add`/`remove`, the
metadata handshake's timeout and read cap, the deliberate absence of a timeout on dispatched plugin
runs, and the absence of any caching layer — is architecturally sound as specified and needs no
change.

## Handoff to Developer

- Extend analysis.md Developer Task 7 (`plugin list`) and Task 8 (`saturday help`): fetch metadata
  for all discovered plugins concurrently (bounded parallelism via `errgroup` or a fixed worker
  pool), not in a sequential loop. `doctor` is unaffected — it does not call `internal/metadata` in
  slice 1.
- Add the wall-clock fitness-function test described above (N fake plugins each sleeping 2s,
  asserting total time stays near 2s, not N × 2s) alongside the existing `internal/metadata`
  timeout/cap tests — one more case in the same test set, not a new file.
- No other task list, file list, or acceptance criterion in `analysis.md`/`architecture-notes.md`
  needs to change as a result of this review.