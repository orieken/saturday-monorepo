---
feature: "atlas-ai-review"
bounded_context: ""
domain_terms: ["Atlas", "Site Model", "Layer", "Dependency (Edge)", "Verdict", "Smell", "Finding", "Preset", "Review", "Rules pack", "Rule id", "Review input", "Provider"]
files_touched: ["packages/saturday-atlas/src/domain/review.ts", "packages/saturday-atlas/src/providers/anthropic-review-provider.ts", "packages/saturday-atlas/src/review/rules-pack.ts", "packages/saturday-atlas/src/review/build-input.ts", "packages/saturday-atlas/src/review/redact.ts", "packages/saturday-atlas/src/review/token-budget.ts", "packages/saturday-atlas/src/review/validate-output.ts", "packages/saturday-atlas/src/review/run-review.ts", "packages/saturday-atlas/tests/review-boundary.test.ts", "packages/saturday-atlas/tests/build-input.test.ts", "packages/saturday-atlas/tests/redact.test.ts", "packages/saturday-atlas/tests/token-budget.test.ts", "packages/saturday-atlas/tests/validate-output.test.ts", "packages/saturday-atlas/tests/rules-pack.test.ts", "packages/saturday-atlas/tests/run-review.test.ts", "packages/saturday-atlas/tests/cli-review.test.ts", "packages/saturday-atlas/tests/review-panel.spec.ts", "packages/saturday-atlas/package.json", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/src/index.ts", "packages/saturday-atlas/src/report/render.ts", "packages/saturday-atlas/src/report/template.ts", "packages/saturday-atlas/tests/config-boundaries.test.ts", "packages/saturday-atlas/tests/render.test.ts", "pnpm-lock.yaml"]
issue_refs: ["intake/atlas-ai-review", "features/saturday-atlas-ai-review.md"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: atlas-ai-review

## Files Created

- packages/saturday-atlas/src/domain/review.ts
- packages/saturday-atlas/src/providers/anthropic-review-provider.ts
- packages/saturday-atlas/src/review/rules-pack.ts
- packages/saturday-atlas/src/review/build-input.ts
- packages/saturday-atlas/src/review/redact.ts
- packages/saturday-atlas/src/review/token-budget.ts
- packages/saturday-atlas/src/review/validate-output.ts
- packages/saturday-atlas/src/review/run-review.ts
- packages/saturday-atlas/tests/review-boundary.test.ts
- packages/saturday-atlas/tests/build-input.test.ts
- packages/saturday-atlas/tests/redact.test.ts
- packages/saturday-atlas/tests/token-budget.test.ts
- packages/saturday-atlas/tests/validate-output.test.ts
- packages/saturday-atlas/tests/rules-pack.test.ts
- packages/saturday-atlas/tests/run-review.test.ts
- packages/saturday-atlas/tests/cli-review.test.ts
- packages/saturday-atlas/tests/review-panel.spec.ts

## Files Modified

- packages/saturday-atlas/package.json
- packages/saturday-atlas/src/cli.ts
- packages/saturday-atlas/src/index.ts
- packages/saturday-atlas/src/report/render.ts
- packages/saturday-atlas/src/report/template.ts
- packages/saturday-atlas/tests/config-boundaries.test.ts
- packages/saturday-atlas/tests/render.test.ts
- pnpm-lock.yaml

## Files Deleted

None

## Interface Design

- domain/review.ts: ReviewProvider { hasCredential(): Promise<boolean>; review(input: ReviewInput): Promise<ReviewOutcome> }
- domain/review.ts: ReviewOutcome = { kind: 'completed', responseText, model, inputTokens } | { kind: 'refused', reason: 'refusal'|'schema_enforcement_failed' } | { kind: 'unavailable', reason: string }
- domain/review.ts: ReviewInput { atlas: Atlas; rulesPack: RulesPack; sourceFiles: ReviewSourceFile[] }; Review { summary, verdicts, rankedChanges, droppedClaimCount, model, generatedAt, inputTokens }; RuleVerdict { ruleId, status, evidence }
- review/rules-pack.ts: DEFAULT_RULES_PACK; buildRulesPack(userFiles: LoadedRulesFile[]): { rulesPack, warnings }
- review/build-input.ts: selectSourceFilePaths(atlas): string[]; buildReviewInput(atlas, rulesPack, sourceFiles): ReviewInput; MAX_SOURCE_FILES = 40
- review/redact.ts: redact(text: string): { text, count }; REDACTED = '[redacted]'
- review/token-budget.ts: applyTokenBudget(input, maxInputTokens): TokenBudgetResult ('ok'|'exceeded'); estimateTokens(text); DEFAULT_MAX_INPUT_TOKENS = 150000
- review/validate-output.ts: parseRawReviewResponse(text): RawReviewResponse | undefined; validateReviewResponse(raw, atlas): ValidatedReview
- review/run-review.ts: runReview(input, provider): Promise<RunReviewResult> ('reviewed'|'refused'|'unavailable')
- providers/anthropic-review-provider.ts: class AnthropicReviewProvider implements ReviewProvider; DEFAULT_MODEL = 'claude-opus-5-6'; NO_CREDENTIAL_HINT
- cli.ts: `saturday-atlas review <dir> [--out f] [--rules p]... [--include-source] [--dry-run] [--max-input-tokens n] [--model name]`, exit codes 0/2/3/4/5; exported runReviewCommand(directory, values, provider?) for test injection
- report/render.ts: renderAtlasPage(atlas: Atlas, review?: Review): string — embeds `{atlas, review}` (was bare atlas)

## Named Refactoring Log

- **Extract Function** on `cli.ts main()/runReviewCommand()` — Splitting the review subcommand's original single function into runScan/runInit/prepareReview/runReviewCommand/loadRulesPack/readIncludedSourceFiles/printPreSendSummary/writeReviewResult/assertNever kept every function under the 30-line hard ceiling (ARCHITECTURE_RULES) after the new subcommand's flags and branches were added.
- **Extract Function** on `providers/anthropic-review-provider.ts review()` — The original review() mixed request building, the SDK call, stop-reason classification and error classification in one ~25-line method, over the Sandi Metz method-length ceiling; split into buildRequestParams/sendRequest/classifyMessage/classifyError.
- **Extract Function** on `review/token-budget.ts applyTokenBudget()` — The original ~35-line function computed per-part token costs, dropped green edges, and named the largest remaining part all inline; split into countParts/dropGreenEdges/nameLargestPart, each a single clear responsibility.
- **Introduce Parameter Object** on `cli.ts ReviewSetup` — prepareReview() was threading six related values (atlas, rulesPack, sourceFiles, redactedCount, maxInputTokens, dryRun) to runReviewCommand(); grouped into one ReviewSetup record instead of a six-element tuple.

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage)
- [x] No function exceeds 30 LOC — Verified by inspection after the three Extract Function passes above; longest remaining function body is ~15 lines (prepareReview).
- [x] Cyclomatic complexity < 7 on all new functions
- [x] No primitive obsession: domain concepts wrapped in value objects, not raw strings/ints — RuleStatus/EdgeVerdict-style controlled-vocabulary string unions follow the existing domain/model.ts convention rather than introducing new value-object classes — consistent with the codebase, not a gap.
- [x] No feature envy: methods use their own class's data more than another's
- [x] No magic numbers or strings: all literals are named constants — REQUEST_TIMEOUT_MS, MAX_TOKENS, MAX_SOURCE_FILES, DEFAULT_MAX_INPUT_TOKENS, DEFAULT_MODEL are all named.
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — Enforced going forward by tests/review-boundary.test.ts and the new review/ describe block in tests/config-boundaries.test.ts, both passing.

## Simple Design Verification

- [x] Passes all tests — 266/266 Vitest tests, 15/15 Playwright tests, clean tsc --noEmit, clean tsup build.
- [x] Reveals intention — classifyMessage/classifyError/countParts/dropGreenEdges/nameLargestPart named after the three Extract Function passes.
- [x] No duplication
- [x] Fewest elements — No provider-selection factory/registry was built for a single real implementation, per architecture-notes.md's explicit call against premature generalization.

## Key Decisions

- ReviewProvider.hasCredential() is async (Promise<boolean>), not sync as architecture-notes.md specified.: Read the installed @anthropic-ai/sdk v1.25.0's own .d.ts: its profile-based credential lookup (loadConfig() from '@anthropic-ai/sdk/core/credentials') is itself async file I/O. A sync hasCredential() would have to duplicate or ignore the `ant auth login` profile path, violating the AC that credentials come only from the SDK's own lookup.
- The adapter uses client.beta.messages.stream() with betas: ['server-side-fallback-2026-07-01'] and fallbacks: 'default', not the stable client.messages API.: Confirmed by reading the installed SDK's type declarations directly (no guessing): adaptive thinking, output_config.format structured output, and the refusal/schema_enforcement_failed stop reasons are already GA in this version, but the fallbacks field is beta-only, exactly matching the Oscar design-gate note added to architecture-notes.md.
- No zod dependency; output_config.format is a plain JSON-schema object, and review/validate-output.ts hand-parses and validates the response text.: zodOutputFormat requires adding zod, which this project doesn't otherwise use; a hand-rolled shape check keeps validate-output.ts dependency-free and matches the use-case layer's existing no-framework-dependency convention.
- Added a test-only third parameter to the exported runReviewCommand(directory, values, provider?), defaulting to `new AnthropicReviewProvider(...)`.: cli.ts is the only file allowed to construct the real adapter, but a black-box call to main() would otherwise transitively construct it even from a test file that never writes the literal constructor text — this seam lets every automated test inject a fake, satisfying 'CI makes no network call and sets no key' without weakening the single-constructor rule (tests/review-boundary.test.ts still passes).
- The 'how to set a credential' hint string (which names ANTHROPIC_API_KEY) lives in providers/anthropic-review-provider.ts as NO_CREDENTIAL_HINT, imported by cli.ts.: cli.ts's own source text must never reference the literal env var name per architecture-notes.md's fitness function — moving the string (not a method) into the adapter file satisfies that literally while keeping the exit-3 message helpful.
- token-budget.ts's token count is always a local chars÷4 estimate, never the SDK's remote count-tokens endpoint; computed once per edge and subtracted, never re-estimated per drop.: Directly addresses both findings in performance-engineer.md: a remote count call would silently break --dry-run's zero-network/no-credential guarantee, and re-estimating the whole input per dropped edge would be O(edges²).

## Deviations from Analysis

- Update README.md (Developer Task #11): The developer agent's own Rules explicitly forbid updating documentation files ('Do NOT update documentation files. That is the tech writer's job.'). Left entirely to tech-writer, including the trust-boundary statement and the measured manual-run cost placeholder.
- Add the five new Domain Language terms to DOMAIN_DICTIONARY.md Section 8: architecture-notes.md's Open Architectural Questions flagged this file as outside the claim's declared scope paths (packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-ai-review/**) and asked for a human decision on scope. Left untouched per approval-gates.md's out-of-boundary-write gate.
- ReviewProvider.hasCredential() signature (architecture-notes.md specified synchronous): See keyDecisions — made it async because the real SDK's own credential lookup is async file I/O; a sync version would have had to bypass the SDK's own profile resolution.
- DevOps Task #1 (confirm CI sets no ANTHROPIC_API_KEY) and #2 (confirm pnpm-lock.yaml scoping): Out of developer scope (CI config is devops-engineer's job). No .github/workflows/** change was made or needed. The pnpm-lock.yaml diff after `pnpm install` was verified this session: 56 insertions, 0 deletions, touching only the saturday-atlas importer plus new @anthropic-ai/sdk package entries — devops-engineer should still do the final pre-merge check per their own task list.

## Dependencies Added

- `@anthropic-ai/sdk` ^1.25.0 — The sole production dependency of providers/anthropic-review-provider.ts, the one file allowed to import it. Installed via `pnpm install --filter @orieken/saturday-atlas`; the resulting pnpm-lock.yaml diff is additive-only and scoped to this importer.

## Notes for QA

- tests/cli-review.test.ts already proves a fixed fake key (sk-ant-api03-...) never appears in stdout, stderr, or the written report across the dry-run/success/refusal/timeout/exit-5 paths — reuse or extend that constant rather than inventing a second one.
- providers/anthropic-review-provider.ts is deliberately at ~24% automated coverage: no test constructs or calls the real adapter, by design, so CI needs no ANTHROPIC_API_KEY and makes no network call. Verifying the adapter's real request/response shape against a live Anthropic account is the explicit human follow-up the spec's Definition of Done calls for — not an automated QA task.
- The one-quoted-line-per-claim AC is implemented as 'show only the first line of each rankedChanges string' (template.ts's firstLineOnly) — the response schema gives verdicts no free-text/source-quote field at all, so there is nothing to clip on a verdict itself. Flag to spec-writer if per-verdict quoting was actually intended.
- redact.ts's pattern list (Anthropic/OpenAI/GitHub/AWS/Slack key shapes, Bearer headers, and a generic api-key/secret/token/password-assigned literal) is a deliberately small, documented set, not a general secret scanner — broadening it is a product decision, not a defect in what's shipped.
- Unit/integration coverage for every CLI exit path (0/2/3/4/5), --rules folding, --include-source selection+redaction, and the review panel's rendering (textContent-only, one-line-per-claim, footer fields) already exists in tests/cli-review.test.ts and tests/review-panel.spec.ts — this is a head start, not a substitute for the acceptance-level coverage in your own task list.

## Notes for DevOps

- No .github/workflows/** change was made or is needed: every automated test uses a fake ReviewProvider, so the saturday-atlas test job continues to need no ANTHROPIC_API_KEY and makes no network call.
- pnpm-lock.yaml diff after `pnpm install --filter @orieken/saturday-atlas` for @anthropic-ai/sdk: 56 insertions, 0 deletions, confined to the packages/saturday-atlas importer's dependency entry plus new package entries for @anthropic-ai/sdk and its transitive deps — please re-verify at merge time per your own task list.
