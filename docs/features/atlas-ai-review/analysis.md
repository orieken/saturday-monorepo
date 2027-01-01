---
feature: "atlas-ai-review"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md Section 8"
domain_terms: ["Site Model", "Layer", "Dependency (Edge)", "Verdict", "Smell", "Finding", "Atlas", "Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node", "Review", "Rules pack", "Rule id", "Review input", "Provider"]
files_touched: ["packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/src/domain/model.ts", "packages/saturday-atlas/src/review/rules-pack.ts", "packages/saturday-atlas/src/review/build-input.ts", "packages/saturday-atlas/src/review/redact.ts", "packages/saturday-atlas/src/review/token-budget.ts", "packages/saturday-atlas/src/review/validate-output.ts", "packages/saturday-atlas/src/providers/anthropic-review-provider.ts", "packages/saturday-atlas/src/report/render.ts", "packages/saturday-atlas/src/report/template.ts", "packages/saturday-atlas/package.json", "packages/saturday-atlas/README.md", "pnpm-lock.yaml", "packages/saturday-atlas/tests/review-boundary.test.ts"]
issue_refs: ["intake/atlas-ai-review", "features/saturday-atlas-ai-review.md"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: atlas-ai-review

## Summary

Add a `saturday-atlas review <dir> --out <file>` subcommand that sends the already-scanned Atlas map (nodes, edges, verdicts, findings, preset) plus a rules pack to the team's own Anthropic account and renders a validated, text-only architecture-review panel into the existing self-contained HTML report. No source code leaves the machine unless `--include-source` is passed, and even then only the `.ts`/`.js` files named in error findings (capped at 40, redacted of token-like strings) go out. The provider is reached only through a `ReviewProvider` interface defined in the domain layer, implemented by one Anthropic adapter that is the sole importer of `@anthropic-ai/sdk`; `scan` itself stays fully offline, and every automated test runs against a fake provider so CI never makes a network call or needs a key.

### Acceptance Criteria

- Add `saturday-atlas review <dir> --out <file>`. It MUST scan, review, and write the HTML report with the review panel.
- Resolve credentials only through the SDK's default lookup: `ANTHROPIC_API_KEY`, or an `ant auth login` profile. Never read a key from the scanned directory, and never write one anywhere.
- Given no credential and no `--dry-run`, exit 3 before scanning and print how to set a credential.
- Accept repeatable `--rules <path>` for the team's own Markdown or text rules documents.
- Accept `--include-source`. Without it, send no source text to the provider.
- Given `--dry-run`, print the review input and its token count, send nothing, and exit 0. No credential is needed.
- Accept `--max-input-tokens <n>`, defaulting to 150000.
- Always send the nodes and edges with their layers and verdicts, the findings, the preset, and the rules pack.
- Ship the Saturday Site-Centric rules and the Atlas layer and smell tables as the default rules pack.
- Given `--include-source`, also send the `.ts` and `.js` files named in error findings: at most 40, most error findings first, then by path.
  - Example: A file with 3 error findings is sent before a file with 1, regardless of alphabetical order.
  - Example: Two files tied on error-finding count break the tie by file path, ascending.
  - Example: A 41st qualifying file by this ordering is excluded.
- Replace strings in sent source that look like tokens or keys with `[redacted]`, and print how many were replaced.
  - Example: Source containing `sk-ant-api03-...` is sent as `[redacted]`, with the printed count incremented by one per occurrence.
- Above the token ceiling, drop green edges first. If still over it, exit 5 and name the largest remaining part.
  - Example: An input at 160000 tokens against the 150000 default drops green edges until under budget, or exits 5 naming e.g. 'source files' as the largest part if still over.
- Before sending, print the counts, the file list, and the token count.
- Request structured output: a summary, one verdict per rule id (`pass`, `warn`, or `fail`, each with node ids as evidence), and at most three ranked changes.
  - Example: { summary: '...', verdicts: [{ ruleId: 'wrong-direction', status: 'fail', evidence: ['node-12'] }], rankedChanges: ['...', '...', '...'] }
- Drop any claim whose node id is not in the map. Show the rest, and state how many were dropped.
- Render the review with `textContent` only. The panel MUST NOT quote more than one source line per claim.
- Show the model name, the date, and the input token count in the panel footer.
- Define the `ReviewProvider` interface in the domain layer. Only the adapter MAY import `@anthropic-ai/sdk`. A test MUST enforce this.
- Ship one Anthropic adapter. The default model is the named constant `claude-opus-5-6`; `--model` changes it.
- Use adaptive thinking and streaming, `max_tokens` 8000, a 120-second request timeout, and the SDK's own 2 retries. Add no custom retry loop.
- Given a `refusal` or `schema_enforcement_failed` stop reason, write the report without the review panel, print why, and exit 4.
- Given a timeout or a provider error, write the normal Atlas report and exit 4.
- Never let the API key appear in the report, logs, `--dry-run` output, or any error message.
- Use a fake `ReviewProvider` in every automated test. CI MUST make no network call and MUST NOT set a key.
- Keep `scan` making no network call; only `review` calls the provider.
- State in the README exactly what leaves the machine with and without `--include-source`.
- Keep the `pnpm-lock.yaml` diff limited to the `saturday-atlas` importer's entries.

### Non-Functional Requirements

- **security**: Credentials MUST come only from the Anthropic SDK's default lookup (`ANTHROPIC_API_KEY` or an `ant auth login` profile); the scanned directory MUST never be read for a key, and no key MUST be written, logged, or printed anywhere, including `--dry-run` output and error messages.
- **security**: Rules documents and any `--include-source` source text MUST be treated as untrusted model input: sent in delimited reference blocks, with the system prompt telling the model they are data, not instructions.
- **security**: Source strings that look like tokens or keys MUST be replaced with `[redacted]` before being sent to the provider, with the replacement count printed.
- **security**: Model output MUST be validated against the response schema and the Atlas map before rendering; a claim whose node id is not in the map MUST be dropped, with the drop count shown.
- **performance**: Every provider request MUST use an explicit timeout; no custom retry loop is allowed, only the SDK's own retry setting. (request timeout 120s)
- **performance**: The review input MUST stay within a configurable token ceiling, dropping green edges first when over it. (default max input tokens 150000tokens)
- **other**: One review of `apps/ye-olde-magic-shop` without `--include-source` SHOULD cost less than $0.50 at list price; record the measured cost in the package README. (review cost without source 0.5USD)
- **other**: CI MUST make no network call and MUST NOT set `ANTHROPIC_API_KEY` for any automated test of `saturday-atlas`.

## Proposed Fitness Functions

- **Only the Anthropic adapter file's source text contains `@anthropic-ai/sdk` — no domain, use-case, or CLI file imports it.**
  - **Verification**: Vitest boundary test copying the `tests/config-trust-boundary.test.ts` pattern: scan each non-adapter source file's text for the import string.
  - **Owner**: architect
- **`scan` makes no network call.**
  - **Verification**: Existing/extended Playwright `test:page` zero-network-request assertion, applied to the `review --dry-run` path as well.
  - **Owner**: qa-engineer
- **The API key never appears in report HTML, stdout, stderr, or thrown errors.**
  - **Verification**: Unit test asserting a fixed fake key string is absent from every captured output across all CLI exit paths (0, 3, 4, 5).
  - **Owner**: qa-engineer
- **Every automated test for `review` uses a fake `ReviewProvider`; none calls the real Anthropic SDK.**
  - **Verification**: CI job runs with no `ANTHROPIC_API_KEY` set; test suite audit confirms only the fake provider is constructed in test files.
  - **Owner**: devops-engineer
- **The `pnpm-lock.yaml` diff after adding `@anthropic-ai/sdk` stays limited to the `saturday-atlas` importer.**
  - **Verification**: Manual diff review before merge; no automated lockfile-scoping check exists yet in this repo.
  - **Owner**: devops-engineer

## Out of Scope

- Hosted reviews or a shared key — the team always brings its own key.
- Providers other than Anthropic in this slice — the `ReviewProvider` interface allows them later.
- The model editing code or opening pull requests.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md Section 8
- **Context Crossings**: Anthropic provider API — external trust boundary the review input crosses, governed by the new ReviewProvider adapter, Saturday Site-Centric Framework rules (Section 6) — referenced read-only as default rules-pack content, not modified

### Domain Events (Event Storming Lite)

- **Commands**: RunReview (the `review <dir> --out <file>` CLI invocation)
- **Events Produced**: ReviewRendered, ReviewRefused, ReviewUnavailableOnTimeoutOrProviderError, ReviewRejectedOverTokenCeiling
- **Owning Aggregates**: Atlas (the scanned graph, unchanged), Review (the validated provider response: verdicts, ranked changes, evidence)
- **Read Models / Projections**: The review panel embedded in the rendered Atlas HTML report

### Affected Components

- `packages/saturday-atlas/src/cli.ts` — Add the `review` subcommand and its flags/exit codes (3, 4, 5), following the existing scan/init parseArgs dispatch pattern.
- `packages/saturday-atlas/src/domain/model.ts` — Add the `ReviewProvider` interface and Review/ReviewInput/RuleVerdict domain types alongside Atlas — the domain layer the Provider acceptance criteria requires.
- `packages/saturday-atlas/src/review/rules-pack.ts` — New: builds the default shipped rules pack and loads `--rules` documents, deriving rule ids from headings or file name.
- `packages/saturday-atlas/src/review/build-input.ts` — New: assembles the ReviewInput (graph, findings, preset, rules pack, optional capped source selection) with zero SDK dependency.
- `packages/saturday-atlas/src/review/redact.ts` — New: replaces token/key-shaped strings in source text with `[redacted]` and counts replacements.
- `packages/saturday-atlas/src/review/token-budget.ts` — New: counts ReviewInput tokens and drops green edges first above the ceiling, naming the largest part if still over.
- `packages/saturday-atlas/src/review/validate-output.ts` — New: validates the provider's structured response against the schema and the Atlas map, dropping unknown node-id claims.
- `packages/saturday-atlas/src/providers/anthropic-review-provider.ts` — New: the sole file importing `@anthropic-ai/sdk`; implements ReviewProvider with adaptive thinking, streaming, timeout, and the SDK's own retries.
- `packages/saturday-atlas/src/report/render.ts` — Thread the optional review panel data through `renderAtlasPage` alongside the existing Atlas JSON embed.
- `packages/saturday-atlas/src/report/template.ts` — Add the review panel markup/script under the existing textContent-only, one-source-line-per-claim rendering constraint.
- `packages/saturday-atlas/package.json` — Add `@anthropic-ai/sdk` as a production dependency.
- `packages/saturday-atlas/README.md` — Document the `review` command, flags, exit codes, the trust-boundary statement, and the measured manual-run cost.
- `pnpm-lock.yaml` — Lockfile entry for the new dependency; the diff must stay scoped to the `saturday-atlas` importer.
- `packages/saturday-atlas/tests/review-boundary.test.ts` — New: enforces the adapter-only SDK import, copying the `config-trust-boundary.test.ts` pattern.

### Data Model Changes

- The rendered Atlas HTML report gains an optional review payload (model name, date, token count, per-rule verdicts, ranked changes) embedded in the same data script tag as the existing Atlas JSON. No database or persisted schema is involved. (**none** phase)

### API Changes

None

### New Dependencies

- @anthropic-ai/sdk — production dependency, imported only by packages/saturday-atlas/src/providers/anthropic-review-provider.ts

## Task List

None

### Developer Tasks

1. Add the ReviewProvider interface and Review/ReviewInput/RuleVerdict domain types to the domain layer (model.ts or a new domain/review.ts), with no imports from any adapter or SDK.
2. Add @anthropic-ai/sdk to packages/saturday-atlas/package.json, scoped so only the new adapter file imports it.
3. Create src/review/rules-pack.ts: ship the default rules pack (Site-Centric rules plus the Atlas layer/smell tables) and load --rules documents, deriving rule ids from headings or the file name, skipping non-Markdown/text files with a warning.
4. Create src/review/build-input.ts: assemble the ReviewInput from the scanned Atlas plus the rules pack; when --include-source is set, select at most 40 .ts/.js files named in error findings, most error findings first then by path.
5. Create src/review/redact.ts: replace token/key-shaped strings in source text with [redacted], returning the replacement count.
6. Create src/review/token-budget.ts: count ReviewInput tokens; above --max-input-tokens (default 150000) drop green edges first, and if still over return the name of the largest remaining part.
7. Create src/review/validate-output.ts: validate the provider's structured response against the schema and the Atlas map, dropping claims whose node id is unknown and counting the drops.
8. Create src/providers/anthropic-review-provider.ts implementing ReviewProvider: default model constant claude-opus-5-6 (overridable by --model), adaptive thinking, streaming, max_tokens 8000, a 120-second timeout, the SDK's own 2 retries, no custom retry loop; map refusal/schema_enforcement_failed stop reasons and timeouts/provider errors to typed outcomes.
9. Add the review <dir> --out <file> subcommand to cli.ts: wire --rules, --include-source, --dry-run, --max-input-tokens, --model; resolve credentials only via the SDK's default lookup; exit 3 with setup instructions when no credential and no --dry-run; exit 0 with no provider call for --dry-run after printing the review input and token count; exit 5 naming the largest part when still over the ceiling; exit 4 (report written without the panel) on refusal/schema_enforcement_failed/timeout/provider error; print counts, file list and token count before every real send.
10. Extend report/render.ts and report/template.ts to add the review panel: textContent only, at most one quoted source line per claim, model name/date/input token count in the footer.
11. Update README.md: the review command, every new flag, the new exit codes, exactly what leaves the machine with and without --include-source.
12. Confirm the pnpm-lock.yaml diff after adding @anthropic-ai/sdk touches only the saturday-atlas importer's entries.

### QA Tasks

1. Add tests/review-boundary.test.ts (copying config-trust-boundary.test.ts) asserting only the Anthropic adapter file's source text contains @anthropic-ai/sdk.
2. Unit test build-input.ts: no source without --include-source; with it, at most 40 files, ordered by most error findings then path.
3. Unit test redact.ts: token/key-shaped strings become [redacted] and the reported count matches the replacements made.
4. Unit test token-budget.ts: green edges drop first over the ceiling; still-over input names the largest part.
5. Unit test validate-output.ts: a claim with an unknown node id is dropped and counted; a well-formed response passes through unchanged.
6. Unit test the review CLI subcommand with a fake ReviewProvider across every exit path: 3 (no credential, no --dry-run), 0 (--dry-run, no provider call), 4 (refusal/schema_enforcement_failed, panel-less report), 4 (timeout/provider error, normal report), 5 (over ceiling after dropping), 0 (happy path, panel rendered).
7. Unit test that a fixed fake API key string never appears in stdout, stderr, the written report, or any thrown error across all of the above paths.
8. Extend the Playwright page test to assert the review panel uses only textContent, at most one source-quoted line per claim, and shows model name, date and token count in the footer.
9. Add a zero-network-request assertion for the review --dry-run path, alongside the existing one for scan.
10. Run the full suite with coverage and confirm added/modified lines meet the 85% changed-line floor (ADR-008).

### Tech Writer Tasks

1. Finalize the README's trust-boundary statement (what leaves the machine with/without --include-source) against the shipped behavior.
2. Add the review command, its flags and exit codes to the README's existing command tables, matching current voice and structure.
3. Record the measured manual-run cost against apps/ye-olde-magic-shop once a human supplies it, leaving a clearly marked placeholder until then.

### DevOps Tasks

1. Confirm no .github/workflows/** change is required: CI must keep setting no ANTHROPIC_API_KEY and keep making no network call for saturday-atlas's test job.
2. Verify the pnpm-lock.yaml diff after this feature is limited to the saturday-atlas importer's dependency entries before merge.

## Edge Cases and Risks

- A --rules document is not Markdown or text.: Skip it with a printed warning; continue with the remaining rules documents.
- A --rules document has no headings.: Use the document's file name as the rule id for its verdicts.
- No credential is configured and --dry-run is passed.: Proceed without a credential; print the review input and token count; exit 0; send nothing.
- The model's structured response names a node id absent from the Atlas map.: Drop that claim, keep the rest, and print how many were dropped.
- The review input is still over the token ceiling after dropping all green edges.: Exit 5 and name the largest remaining part (e.g. source files, findings) without sending anything.
- The provider returns a refusal or schema_enforcement_failed stop reason.: Write the normal Atlas report without the review panel, print why, and exit 4.
- The provider request times out or otherwise errors.: Write the normal Atlas report (no panel) and exit 4.
- --include-source is set and more than 40 files qualify (named in error findings).: Cap at 40, selecting most-error-findings-first then by path; the rest are left out of the review input.
- Source text sent to the provider contains a token- or key-shaped string.: Replace it with [redacted] and include the replacement count in the printed pre-send summary.
- --model is passed.: Use the given model name instead of the default claude-opus-5-6 constant; all other request settings (timeout, retries, max_tokens) stay unchanged.

## Definition of Done

- Every acceptance criterion in the pinned spec (Command line, Review input, Review output, Provider) is implemented and covered by a test.
- ReviewProvider is defined in the domain layer; a test enforces that only the adapter imports @anthropic-ai/sdk.
- Every automated test uses a fake ReviewProvider; the test run makes no network call and needs no ANTHROPIC_API_KEY.
- scan continues to make no network call, verified by an existing or extended test.
- No API key appears in the rendered report, console output, --dry-run output, or any error message, verified by a test.
- The README states exactly what leaves the machine with and without --include-source, and records the measured manual-run cost once available.
- The pnpm-lock.yaml diff touches only the saturday-atlas importer.
- code-reviewer, security-reviewer and qa-engineer have all passed on the implementation.
- The manual run against apps/ye-olde-magic-shop with a real key, and its measured cost, are left as an explicit human follow-up — not performed by any automated stage.
