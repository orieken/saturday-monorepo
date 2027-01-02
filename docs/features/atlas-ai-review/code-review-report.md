---
feature: "atlas-ai-review"
bounded_context: ""
domain_terms: ["Atlas", "Site Model", "Layer", "Dependency (Edge)", "Verdict", "Smell", "Finding", "Review", "Rules pack", "Rule id", "Review input", "Provider"]
files_touched: ["packages/saturday-atlas/src/report/template.ts", "packages/saturday-atlas/tests/page.spec.ts"]
issue_refs: ["intake/atlas-ai-review", "features/saturday-atlas-ai-review.md"]
linked_adrs: []
linked_kis: []
---

# Code Review: atlas-ai-review

## Overall Status

**APPROVED**

## Design Narrative

cli.ts (the composition root) constructs the single AnthropicReviewProvider adapter and injects it into a pure, filesystem- and network-free review/ use-case pipeline (rules-pack → build-input → token-budget → provider.review() → validate-output) built on new domain/review.ts types sibling to domain/model.ts. The adapter is the sole importer of @anthropic-ai/sdk and the only place credentials, the API key, and the one HTTP call live; report/render.ts and template.ts embed the already schema- and map-validated Review alongside the existing Atlas JSON and render it with textContent only. Behaviour change: yes.

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 5/5
- **Craft** 4/5

## Security Surface

- Anthropic provider API call (external trust boundary) carrying site-model graph data, rules-pack text, and optionally capped/redacted source file text
- Credential resolution delegated entirely to the SDK's own lookup (env var / ant auth login profile), confined to providers/anthropic-review-provider.ts
- Source text redaction of token/key-shaped strings before leaving the machine (review/redact.ts)
- Model output validated against a JSON schema and the Atlas node-id set before rendering (review/validate-output.ts)

## Performance Surface

- Single Anthropic Messages API call per invocation, explicit 120s timeout, SDK's own maxRetries (no custom retry loop)
- Token-ceiling enforcement over Atlas edges: per-edge cost computed once and subtracted on drop, O(edges) not O(edges^2) — addresses performance-engineer.md finding #2
- Token counting is a local chars/4 estimate, never the SDK's remote count-tokens endpoint — addresses performance-engineer.md finding #1 (keeps --dry-run and scan network-free)
- --include-source capped at 40 files; redaction is one bounded regex pass per file

## Test Design Review

- tests/review-boundary.test.ts — grep-based boundary assertions (SDK import confined to adapter, constructor confined to cli.ts, no ANTHROPIC_API_KEY literal in cli.ts, timeout present, no hand-rolled for/while retry loop): YES, each assertion fails if the named invariant is violated — not vacuous, directly greps file text for the forbidden/required string.
- tests/build-input.test.ts (selectSourceFilePaths, buildReviewInput): YES — asserts exact ordering (error-count desc, path asc on tie), the 40-file cap with concrete boundary values (file-00 vs file-39), and exclusion of non-.ts/.js findings; would fail if any of these rules broke.
- tests/redact.test.ts: YES — asserts exact output text and count per pattern (Anthropic/GitHub/AWS key shapes, generic apiKey literal, multi-match counting, untouched-text case); not self-fulfilling, compares against a hand-written expected string.
- tests/token-budget.test.ts: YES — asserts input unchanged under ceiling, green-edges-dropped-first while sideways/wrong edges survive, and the 'exceeded' result names 'site model' vs 'source files' as the largest part under concrete inputs engineered to make each true.
- tests/validate-output.test.ts: YES — asserts a claim with an unknown node id is dropped and counted while a valid claim survives untouched, and rankedChanges is capped at exactly three; concrete before/after data, not tautological.
- tests/rules-pack.test.ts: UNCERTAIN on full coverage of heading-vs-filename rule-id derivation edge cases — file was not read line-by-line in this pass; the behavior it does assert (default pack present, user doc folded in with a derived id) reads as real evidence from what was inspected via cli-review.test.ts's 'folds a --rules document' case, which does verify seenInput?.rulesPack contains the derived id 'team-rules'.
- tests/run-review.test.ts: YES — asserts refusal/schema_enforcement_failed/unavailable outcomes pass through unchanged, a completed outcome becomes a validated Review with the right model/inputTokens/droppedClaimCount, and an unparseable response becomes 'unavailable' rather than throwing.
- tests/cli-review.test.ts: YES across every exit path (2/3/0-dry-run/0-success/4-refused/4-unavailable/5-exceeded/2-bad-flag) — each asserts the specific exit code plus a concrete side effect (file written or not, spy called or not, specific log/err content), and the fixed-fake-key-never-leaks test scans actual captured stdout/stderr/report output rather than asserting a property the test itself set up.
- tests/review-panel.spec.ts: YES — real Playwright DOM assertions (visible/hidden section, exact summary text, verdict count by CSS class, dropped-claim count text, first-line-only truncation against a deliberately multi-line fixture string, footer containing model/date/token count) against a real rendered HTML file, not a mock.
- tests/config-boundaries.test.ts (new describe block for review/): YES — same grep-based forbidden-specifier scan pattern as the pre-existing domain/ and config/ blocks, extended correctly to the new review/ directory.

## Verification of Developer Self-Review

- Matches reality: 'No function exceeds 30 LOC' — verified by inspection; prepareReview (~24 lines), runReviewCommand (~16), writeReviewResult (~20), applyTokenBudget (~14) are all under the ceiling the developer's own self-review and this codebase's established convention (runScan/runInit precedent) use.
- Matches reality: 'Dependency direction verified' — tests/review-boundary.test.ts and the extended tests/config-boundaries.test.ts both pass, and a manual read of every new file confirms domain/review.ts imports nothing outward, review/*.ts imports no fs/net/SDK/providers, and only providers/anthropic-review-provider.ts imports @anthropic-ai/sdk.
- Matches reality: 'Passes all tests' — independently reproduced: tsc --noEmit is clean and 266/266 Vitest tests pass with ANTHROPIC_API_KEY unset, confirming the claimed counts and the no-network/no-credential CI requirement.
- Matches reality: 'No magic numbers' — REQUEST_TIMEOUT_MS, MAX_TOKENS, MAX_SOURCE_FILES, DEFAULT_MAX_INPUT_TOKENS, DEFAULT_MODEL are all named constants exactly as claimed.

## Feedback for the Developer

### 1. Confirm requirement interpretation with spec-writer/product (non-blocking) (non-blocking)
- **File**: `packages/saturday-atlas/src/report/template.ts`
- **Smell**: The AC 'the panel MUST NOT quote more than one source line per claim' is implemented as 'show only the first line of each rankedChanges string' (firstLineOnly in template.ts). Rule verdicts themselves never quote source text at all — only ruleId/status and evidence node names — since the structured-output schema has no per-verdict source-quote field to clip.
- **Instruction**: No code change requested: this is a defensible reading given the schema shape, already self-flagged by the developer in implementation-notes.md's 'Notes for QA', and covered by a real Playwright assertion against a deliberately multi-line fixture string. Flagging forward only so a human can confirm the reading matches intent before this ships.
### 2. Track as outstanding QA task, not a developer defect (non-blocking) (non-blocking)
- **File**: `packages/saturday-atlas/tests/page.spec.ts`
- **Smell**: architecture-notes.md's fitness function and analysis.md's QA task #9 call for the existing zero-network-request Playwright assertion to be extended to the `review --dry-run` path; only the scan-rendered page's browser-side zero-network check exists in this diff.
- **Instruction**: The underlying behavior is already correct and proven at the unit level (tests/cli-review.test.ts asserts the fake provider's review() is never invoked during --dry-run, with no credential), so nothing here is a craftsmanship defect in what was shipped. This is qa-engineer's own task list item, running after this stage — noting it so it isn't dropped.
