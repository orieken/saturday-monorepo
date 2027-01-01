---
feature: "atlas-ai-review"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md Section 8"
domain_terms: ["Atlas", "Site Model", "Dependency", "Edge", "Verdict", "Smell", "Preset"]
files_touched: ["packages/saturday-atlas/src/domain/review.ts", "packages/saturday-atlas/src/review/", "packages/saturday-atlas/src/providers/anthropic-review-provider.ts", "packages/saturday-atlas/src/report/render.ts, src/report/template.ts", "packages/saturday-atlas/src/cli.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: atlas-ai-review

## Structural Decisions

### Add a new domain/review.ts file (not an extension of domain/model.ts) holding the ReviewProvider interface and the Review, ReviewInput, RuleVerdict, ReviewOutcome and ReviewRefusalReason types.
- **Rationale**: Atlas and Review are two distinct aggregates per the analyst's domainEvents section. model.ts is 85 lines scoped entirely to the Atlas aggregate; growing it to also carry the Review/Provider contract would mix two bounded concepts in one file for no benefit. A sibling domain/review.ts keeps each file's responsibility singular and is covered automatically — with zero edits — by the existing domain-layer-never-imports-outward test, which globs every file under src/domain/.
- **Trade-offs**:
  - Two files to read instead of one when reasoning about the full domain surface, but this is a Fowler 'Extract Class'-shaped split, not fragmentation — each file maps to one aggregate.
- **Fitness Function**: domain/review.ts (like every file under src/domain/) imports nothing from scan/, config/, report/, review/, providers/ or cli.ts — verified by No edit needed: tests/config-boundaries.test.ts already uses it.each(readdirSync(resolve(SRC,'domain'))) and will pick up the new file automatically.
### ReviewProvider exposes exactly two methods: hasCredential(): boolean (synchronous, no network call) and review(input: ReviewInput): Promise<ReviewOutcome>, where ReviewOutcome is a discriminated union over kind: 'rendered' | 'refused' | 'unavailable'.
- **Rationale**: The spec's four provider-facing outcomes (success, refusal/schema_enforcement_failed, timeout, provider error) are expected business outcomes with their own CLI exit codes (0, 4, 4), not exceptional faults — Clean Architecture's use-case layer should model expected outcomes as data the caller switches on, reserving thrown exceptions for truly unexpected failures. hasCredential() lets cli.ts ask 'can we proceed' (exit 3 otherwise) without cli.ts itself inspecting ANTHROPIC_API_KEY or any other credential source directly — only the adapter, which is the SDK's sole importer, is allowed to resolve credentials.
- **Trade-offs**:
  - Introduces a new exhaustiveness-check idiom (assertNever) to this package, which has none today — flagging this explicitly as a new pattern, justified because a missed ReviewOutcome.kind branch would silently produce the wrong exit code against an acceptance criterion.
- **Fitness Function**: cli.ts exhaustively handles every ReviewOutcome.kind variant — verified by A `default: assertNever(outcome)` branch in cli.ts's switch, enforced at build time by tsc --strict (already the project's TypeScript mode) rejecting a non-never default argument.
### review/ (rules-pack.ts, build-input.ts, redact.ts, token-budget.ts, validate-output.ts, and a new run-review.ts orchestrator) is a pure, filesystem- and network-free Use Cases layer. It never imports providers/ or '@anthropic-ai/sdk', and never imports node:fs/node:net/node:http/node:child_process. cli.ts reads --rules file text and (for --include-source) source text via the existing scan/source-files.ts reader, then passes plain strings into review/.
- **Rationale**: Mirrors the already-enforced config/ rule ('config layer never touches the filesystem or network outside init.ts') and keeps review/ testable with a fake ReviewProvider and no fs mocking — the qa-engineer's 'every automated test uses a fake ReviewProvider, CI makes no network call' requirement falls out of this for free. run-review.ts is the single orchestration function cli.ts calls: build rules pack → build input → token-budget trim → provider.review() → validate-output.
- **Trade-offs**:
  - cli.ts grows a little (it now owns all I/O for --rules and --include-source), but this is the same shape as the existing init.ts carve-out and keeps the use-case layer's boundary simple to state and check.
- **Fitness Function**: No file under src/review/ contains '@anthropic-ai/sdk', '../providers/', 'node:fs', 'node:net', 'node:http' or 'node:child_process' — verified by New describe block in tests/config-boundaries.test.ts, same it.each(readdirSync(...)) pattern as the existing domain/ and config/ blocks — not a new file, an extension of the existing one.
### providers/anthropic-review-provider.ts is the sole file in the package that may contain the string '@anthropic-ai/sdk', and the sole file that may construct 'new AnthropicReviewProvider('. Model selection (default constant claude-opus-5-6, overridable by --model) is a constructor-time argument to the adapter, not a per-call parameter on ReviewProvider.review().
- **Rationale**: Keeps the domain-layer ReviewProvider.review(input) signature provider-config-agnostic — the caller shouldn't need to know or repeat the model on every call. cli.ts is the composition root: it alone imports and instantiates the concrete adapter and injects it as a ReviewProvider into run-review.ts, which is what makes the fake-provider-everywhere testing requirement enforceable.
- **Trade-offs**:
  - Changing model mid-run (not in scope) would require a new adapter instance; acceptable since this is a one-shot CLI invocation.
- **Fitness Function**: Only src/providers/anthropic-review-provider.ts contains '@anthropic-ai/sdk'; only src/cli.ts contains 'new AnthropicReviewProvider(' — verified by New tests/review-boundary.test.ts, copying the FORBIDDEN-string-scan pattern already used in tests/config-trust-boundary.test.ts, run over every src/**/*.ts file with the one named exception per assertion.
### cli.ts never references the literal 'ANTHROPIC_API_KEY' (or any other credential env var name) in its own source text; the no-credential/exit-3 check is made only by calling ReviewProvider.hasCredential().
- **Rationale**: AC requires credentials to be resolved only through the SDK's default lookup (env var or an `ant auth login` profile) and never read from the scanned directory. If cli.ts also inspected ANTHROPIC_API_KEY directly to decide exit 3, it would duplicate — and could drift from — the SDK's own, profile-aware resolution logic. Routing the check through the adapter keeps one source of truth for 'is a credential available'.
- **Fitness Function**: src/cli.ts's source text contains no reference to 'ANTHROPIC_API_KEY' or another credential-shaped env var name — verified by Text-scan assertion added to tests/review-boundary.test.ts alongside the SDK-import checks.
### No custom retry loop and no CircuitBreaker/ExponentialBackoffStrategy wrapper is added around the Anthropic call. The adapter relies exclusively on the SDK's own maxRetries default (2), which is itself an exponential-backoff strategy.
- **Rationale**: architecture-guardrails.md #5 requires a framework-provided CircuitBreaker or ExponentialBackoffStrategy and forbids a custom for/while+sleep retry loop — the SDK's built-in retry satisfies the former without writing the latter. A CircuitBreaker specifically protects against cascading failures across many calls sharing a process; this CLI makes at most one logical review request per run, so a CircuitBreaker has no repeated-failure pattern to protect against here.
- **Trade-offs**:
  - If `review` is ever run in a long-lived process (e.g., a future daemon mode) sharing one adapter instance across many invocations, this decision should be revisited — a CircuitBreaker becomes relevant once calls repeat in the same process.
- **Fitness Function**: providers/anthropic-review-provider.ts contains no hand-written retry loop (a for/while combined with a sleep/setTimeout around the SDK call) — verified by Text-scan heuristic in tests/review-boundary.test.ts; the real backstop is code-reviewer and security-reviewer reading the adapter, since a grep cannot prove the absence of every possible loop shape.
### Every call to the Anthropic Messages API in providers/anthropic-review-provider.ts sets an explicit 120-second request timeout.
- **Rationale**: architecture-guardrails.md #5 requires every network call to have an explicit timeout; this is the feature's only network call (scan and --dry-run both stay fully offline).
- **Fitness Function**: The adapter's SDK call site configures an explicit timeout — verified by Text-scan smoke check (file contains a timeout option) in tests/review-boundary.test.ts; definitive verification is a code-review read, since a grep cannot confirm the value is wired to the actual request rather than dead code.
### report/render.ts and report/template.ts take the domain Review type directly as an optional second argument — no separate ReviewPanelViewModel/DTO is introduced.
- **Rationale**: By the time Review reaches the report layer it has already passed validate-output.ts (schema- and map-validated, unknown-node-id claims dropped, ranked changes capped at three) — it is already a bounded, presentation-safe shape. Adding a parallel view-model would duplicate the same five fields for no behavioral difference, violating Kent Beck's 'fewest elements' rule. report/ depending on domain/review.ts is ordinary inward Adapter→Entities dependency, not an inversion.
- **Fitness Function**: judgment-only — By the time Review reaches the report layer it has already passed validate-output.ts (schema- and map-validated, unknown-node-id claims dropped, ranked changes capped at three) — it is already a bounded, presentation-safe shape. Adding a parallel view-model would duplicate the same five fields for no behavioral difference, violating Kent Beck's 'fewest elements' rule. report/ depending on domain/review.ts is ordinary inward Adapter→Entities dependency, not an inversion.
### No provider-selection abstraction (factory, registry, or env-driven switch) is introduced for choosing between multiple ReviewProvider implementations. cli.ts directly constructs AnthropicReviewProvider since it is the only implementation that exists.
- **Rationale**: The spec's own Decisions section says a second provider 'waits for demand' — building a selection mechanism now, with exactly one real implementation and one fake test implementation, is Premature Generalization. Guardrail #7 and the design-principles 'fewest elements' rule both favor deferring this until a second provider is actually requested; the ReviewProvider interface itself is already the seam a future factory would sit behind.
- **Fitness Function**: judgment-only — The spec's own Decisions section says a second provider 'waits for demand' — building a selection mechanism now, with exactly one real implementation and one fake test implementation, is Premature Generalization. Guardrail #7 and the design-principles 'fewest elements' rule both favor deferring this until a second provider is actually requested; the ReviewProvider interface itself is already the seam a future factory would sit behind.
### No OpenTelemetry instrumentation is added for this feature.
- **Rationale**: grep over src/ and package.json shows saturday-atlas has zero existing OTel wiring today — it is a one-shot, build-time CLI, not a Saturday Site/Flow runtime object, which is what architecture-guardrails.md #8's 'adapter or interceptor layer' language targets. Introducing OTel here would be this package's first instance and is out of this feature's scope; flagging as judgment-only rather than silently skipping it.
- **Fitness Function**: judgment-only — grep over src/ and package.json shows saturday-atlas has zero existing OTel wiring today — it is a one-shot, build-time CLI, not a Saturday Site/Flow runtime object, which is what architecture-guardrails.md #8's 'adapter or interceptor layer' language targets. Introducing OTel here would be this package's first instance and is out of this feature's scope; flagging as judgment-only rather than silently skipping it.
### The pre-send console summary (node/edge/file counts, the capped file list, the token count) and the printed redaction/dropped-claim counts emit only properties — counts, paths, integers — never prompt text, rules-pack body text, source text, or the API key.
- **Rationale**: architecture-guardrails.md #9 applies to this telemetry even though it is plain console output rather than a formal OTel span: a count or a path answers 'how much/which files' without ever exporting the sensitive text itself.
- **Fitness Function**: No console.log/console.error call site in cli.ts passes ReviewInput source text, rules-pack body text, or any API-key-shaped string as an argument — verified by Partially covered by the existing fixed-fake-key-absence test (proposed by the analyst, owner qa-engineer) across all captured CLI output; the broader 'never prints rule/source text' property cannot be fully grep-proven, so this remains a code-review checklist item alongside the automated check.

## Component Placement

- `ReviewProvider, Review, ReviewInput, RuleVerdict, ReviewOutcome, ReviewRefusalReason` → Entities (Domain) layer, `packages/saturday-atlas/src/domain/review.ts` — New domain types/port for the Review aggregate, kept separate from the Atlas aggregate in model.ts.
- `rules-pack.ts, build-input.ts, redact.ts, token-budget.ts, validate-output.ts, run-review.ts` → Use Cases (Application) layer, `packages/saturday-atlas/src/review/` — Orchestration and business rules for assembling, bounding, sending and validating a review — pure, I/O-free, depends only on domain types and the injected ReviewProvider interface.
- `AnthropicReviewProvider` → Interface Adapters / Frameworks boundary layer, `packages/saturday-atlas/src/providers/anthropic-review-provider.ts` — Implements the domain ReviewProvider port; sole importer of the @anthropic-ai/sdk framework dependency.
- `Review panel rendering` → Interface Adapters (Presenters) layer, `packages/saturday-atlas/src/report/render.ts, src/report/template.ts` — Extends the existing Atlas presenter to also embed the validated Review, following the same textContent-only, escaped-JSON-script-tag pattern already in use.
- `review <dir> --out <file> subcommand` → Frameworks & Drivers (composition root) layer, `packages/saturday-atlas/src/cli.ts` — Parses flags, resolves credentials via ReviewProvider.hasCredential(), reads --rules/--include-source file text from disk, constructs the concrete AnthropicReviewProvider, and calls review/run-review.ts.

## Bounded Context

- **Owning Context**: Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md Section 8
- **Context Crossings**: Anthropic provider API — external trust boundary the review input crosses, governed exclusively by the new ReviewProvider port and its one adapter, Saturday Site-Centric Framework rules (DOMAIN_DICTIONARY.md Section 6) — referenced read-only as default rules-pack content, not modified

## Stability Design

- **SDK-managed Retry (exponential backoff)** on providers/anthropic-review-provider.ts's call to the Anthropic Messages API — The SDK's own maxRetries default (2) already implements exponential backoff, satisfying guardrail #5 without a custom retry loop.
- **Explicit Timeout** on same call site — 120-second request timeout per the spec's NFR; this is the feature's only network call.
- **Fail-Fast with Degraded Fallback** on cli.ts's handling of ReviewOutcome 'refused' and 'unavailable' — On refusal, schema-enforcement failure, timeout, or provider error, the CLI still writes the full Atlas report minus the review panel and exits 4 — a provider-side failure never costs the user the underlying scan.

## Observability Design

- Pre-send summary (counts, file list, token count) emitted from cli.ts, just before calling review/run-review.ts (cardinality: one line per invocation, bounded by the 40-file cap)
- Redaction count emitted from cli.ts, from redact.ts's return value (cardinality: single integer per invocation)
- Dropped-claim count emitted from cli.ts, from validate-output.ts's return value (cardinality: single integer per invocation)

## Layer Boundary Checks

- [PASS] Entities (domain/) must not import Use Cases, Adapters or Frameworks — Checked by reading src/domain/model.ts's imports directly — the mcp__loom__* graph tools were not registered in this session, so this is the manual-read fallback this role's instructions call for. model.ts imports nothing outward today; the new domain/review.ts adds the same zero-outward-import property, enforced going forward by the existing tests/config-boundaries.test.ts glob.
- [PASS] Interface Adapters (report/) must depend only inward, on domain/ — report/render.ts today imports only '../domain/model' and './template'; adding an optional Review argument sourced from '../domain/review' preserves this.
- [NOT_APPLICABLE] Use Cases (the new review/) must not import Adapters (providers/) or Frameworks (@anthropic-ai/sdk, node:fs, node:net, node:http, node:child_process) — review/ does not exist yet; this is the constraint the architecture sets for its creation, to be enforced by the new fitness function rather than checked against existing code.
- [NOT_APPLICABLE] Only one Adapter file may import the Frameworks-layer SDK (@anthropic-ai/sdk) — providers/anthropic-review-provider.ts does not exist yet; enforced going forward by the new tests/review-boundary.test.ts.

## Anti-Pattern Check

- Distributed monolith: not found — Single CLI process; the only cross-process coupling is the explicitly bounded, interface-mediated Anthropic adapter.
- Anemic domain model: not found — Review/ReviewInput/RuleVerdict are plain data types with behavior living in review/*.ts free functions — this matches the existing domain/model.ts convention (types plus free functions like isRanked), not a newly introduced smell.
- God object: not found — Review responsibilities are split across five small review/ files plus one adapter, none of which accumulates multiple reasons to change.
- Shotgun surgery: not found — A future second provider would only require a new providers/ file implementing ReviewProvider — no change to domain/, review/, report/, or cli.ts beyond the composition-root wiring.
- Leaky abstraction: not found — ReviewProvider exposes only hasCredential() and review(input): Promise<ReviewOutcome> — no Anthropic SDK message/stream/stop-reason types cross the port.
- Premature generalization: not found — Avoided deliberately — see the 'no provider-selection abstraction' decision above; the spec's hint at a future second provider was not acted on.

## Fitness Functions

- **domain/review.ts (and every file under src/domain/) imports nothing from scan/, config/, report/, review/, providers/ or cli.ts**
  - **Verification**: Existing tests/config-boundaries.test.ts already globs src/domain/ — no edit needed.
  - **Owner**: architect
- **No file under src/review/ contains '@anthropic-ai/sdk', '../providers/', 'node:fs', 'node:net', 'node:http' or 'node:child_process'**
  - **Verification**: New describe block added to tests/config-boundaries.test.ts, same it.each(readdirSync(...)) pattern as the existing blocks.
  - **Owner**: architect
- **Only src/providers/anthropic-review-provider.ts contains '@anthropic-ai/sdk'; only src/cli.ts contains 'new AnthropicReviewProvider('**
  - **Verification**: New tests/review-boundary.test.ts, copying the FORBIDDEN-string-scan pattern from tests/config-trust-boundary.test.ts.
  - **Owner**: architect
- **src/cli.ts's source text contains no reference to 'ANTHROPIC_API_KEY' or another credential env var name**
  - **Verification**: Text-scan assertion in tests/review-boundary.test.ts.
  - **Owner**: architect
- **cli.ts exhaustively handles every ReviewOutcome.kind variant**
  - **Verification**: A default: assertNever(outcome) branch, enforced at build time by tsc --strict.
  - **Owner**: developer
- **providers/anthropic-review-provider.ts contains no hand-written retry loop and does configure an explicit request timeout**
  - **Verification**: Text-scan heuristics in tests/review-boundary.test.ts; definitive verification is a code-review read of the adapter.
  - **Owner**: architect
- **scan and review --dry-run make zero network requests**
  - **Verification**: Existing Playwright test:page zero-network-request assertion, extended to the review --dry-run path.
  - **Owner**: qa-engineer
- **A fixed fake API key string never appears in report HTML, stdout, stderr or thrown errors across exit codes 0/3/4/5**
  - **Verification**: Vitest assertion over captured output for each CLI exit path.
  - **Owner**: qa-engineer
- **Every automated test for review uses a fake ReviewProvider; CI runs with no ANTHROPIC_API_KEY set**
  - **Verification**: CI job configured with no ANTHROPIC_API_KEY; grep-based test-file audit confirms no test file constructs AnthropicReviewProvider.
  - **Owner**: devops-engineer
- **pnpm-lock.yaml diff after adding @anthropic-ai/sdk stays scoped to the saturday-atlas importer**
  - **Verification**: Manual diff review before merge — no automated lockfile-scoping check exists yet in this repo.
  - **Owner**: devops-engineer

## Refactoring Opportunities

- Extract Function on `src/cli.ts's main()` — main() is already 46 lines handling the scan command inline; adding the review subcommand without extracting a dedicated runReview() dispatcher — mirroring the existing runInit() pattern already in the same file — would push main() past ARCHITECTURE_RULES.md's 30-line function-length ceiling.

## Developer Handoff Notes

- Add domain/review.ts as a new sibling file to domain/model.ts — do not grow model.ts for this. Model ReviewOutcome as a discriminated union over kind: 'rendered' | 'refused' | 'unavailable' so cli.ts can switch on it with an assertNever default branch.
- ReviewProvider needs exactly two methods: hasCredential(): boolean (sync, delegates to the SDK's own credential resolution without a network call) and review(input: ReviewInput): Promise<ReviewOutcome>. Model (claude-opus-5-6 default, --model override) is an AnthropicReviewProvider constructor argument, not a review() parameter.
- cli.ts is the only file allowed to import providers/anthropic-review-provider.ts and to construct it. Everything else receives ReviewProvider as a parameter — this is what lets every automated test use a fake provider.
- review/ stays filesystem- and network-free: cli.ts reads --rules file text and, for --include-source, the capped source file text (reuse the existing scan/source-files.ts reader) and passes plain strings/maps into review/build-input.ts and review/rules-pack.ts.
- Add review/run-review.ts as the single orchestration function cli.ts calls: build rules pack → build input → token-budget trim → provider.review() → validate-output → return the ReviewOutcome-shaped result for cli.ts to branch exit codes on.
- Extend tests/config-boundaries.test.ts with a new describe block for src/review/ (no @anthropic-ai/sdk, no ../providers/, no node:fs/net/http/child_process) rather than a new file — it's the same boundary pattern already enforced there for domain/ and config/.
- Create tests/review-boundary.test.ts (a new file, per analysis.md's affectedComponents) copying tests/config-trust-boundary.test.ts's FORBIDDEN-string-scan style for: only providers/anthropic-review-provider.ts contains '@anthropic-ai/sdk'; nothing outside cli.ts contains 'new AnthropicReviewProvider('; cli.ts itself never contains 'ANTHROPIC_API_KEY'.
- report/render.ts's renderAtlasPage should take an optional second parameter (review?: Review) and embed it in the same escaped-JSON script-tag pattern already used for the Atlas object — no new DTO; Review is already validated and bounded by validate-output.ts before it reaches here.
- template.ts's textContent-only, one-quoted-source-line-per-claim rendering constraint applies to the new review panel's client-side script exactly like the existing finding/snippet rendering — follow that existing pattern rather than inventing new DOM-building helpers.
- Extract a runReview() dispatcher in cli.ts mirroring the existing runInit() pattern, to keep main() under the 30-line function-length ceiling once the review subcommand is wired in.

## Open Architectural Questions

- The claim pins the spec to a sha256 digest and says to stop if features/saturday-atlas-ai-review.md no longer matches it; this stage has no hashing tool either — a human or a Bash-capable stage should confirm it before the developer proceeds.
- DOMAIN_DICTIONARY.md Section 8 needs five new terms this feature introduces (Review, Rules pack, Rule id, Review input, Provider), but that file sits outside the claim's declared scope paths (packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-ai-review/**). Needs a human decision: expand the claim's scope, or handle the dictionary update as a separate follow-up.
- TEAM_TOPOLOGY.md does not exist in this repository, so the team-topology-check for this feature's one Context Crossing (Saturday Atlas → Anthropic provider) was skipped rather than guessed, per this agent's own instructions.
- The exact current @anthropic-ai/sdk API shape for adaptive thinking, streaming, structured-output schema enforcement, and the refusal/schema_enforcement_failed stop reasons was not verified in this session (no network access, package not yet installed) — the developer should confirm it against the installed SDK version before implementing providers/anthropic-review-provider.ts.
- mcp__loom__* graph tools were unavailable in this session (not registered), so every layer-boundary check above was done by reading source imports directly rather than querying the repo graph; this should be re-run against the graph once `loom index`/`loom mcp serve` is available, in case it surfaces an edge the manual read missed.

## Design gate additions (Oscar, 2026-12-31)
- Set `output_config.effort` explicitly in the Anthropic adapter (start at `high` for a review; claude-opus-5-6 defaults to `medium`). Keep it one named constant next to the model constant.
- Turn on server-side refusal fallbacks: beta `server-side-fallback-2026-07-01` with `fallbacks: "default"`. A `refusal` that still comes back keeps the spec's behaviour (report without the panel, exit 4). Read the request shape from the @anthropic-ai/sdk docs or source, don't guess it; unit-test it against the fake/mocked client.
- README: say the default model `claude-opus-5-6` needs 30-day data retention, so an org under zero data retention must pass `--model` with a model it can use.
