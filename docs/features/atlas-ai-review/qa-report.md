---
feature: "atlas-ai-review"
bounded_context: ""
domain_terms: []
files_touched: ["packages/saturday-atlas/tests/validate-output.test.ts", "packages/saturday-atlas/tests/render.test.ts", "packages/saturday-atlas/tests/cli-review.test.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# QA Report: atlas-ai-review

## Test Files Created

None

## Test Files Modified

- packages/saturday-atlas/tests/validate-output.test.ts
- packages/saturday-atlas/tests/render.test.ts
- packages/saturday-atlas/tests/cli-review.test.ts

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 25/27
- Total new tests: 2
- Statement coverage, lowest unit: **41.0%** (`packages/saturday-atlas/src/providers`)
  - `packages/saturday-atlas (all files)`: 95.6%
  - `packages/saturday-atlas/src/review`: 97.5%
  - `packages/saturday-atlas/src/domain`: 100.0%
  - `packages/saturday-atlas/src/providers`: 41.0%
  - `packages/saturday-atlas/src/report`: 100.0%
  - `packages/saturday-atlas/src/scan`: 98.3%
  - `packages/saturday-atlas/src/config`: 98.3%

## Test Results

- Passed: 286
- Failed: 0
- Skipped: 0

## Accessibility Check

- The review panel (#review) carries aria-live="polite" and aria-labelledby pointing at its own heading, so the panel's appearance and content are announced to screen readers without a focus change.
- All review content is plain headings, paragraphs and list items (h2/p/ul/ol/li) — no custom widgets, so default keyboard and AT navigation apply; no new interactive controls were added by this feature.
- Verdict status (pass/warn/fail) is conveyed in the visible text ("ruleId: status") and only additionally by a CSS class — color is not the sole signal.
- Playwright's DOM assertions (review-panel.spec.ts) confirm the rendered text matches; no axe/contrast scan was run since no new color tokens or fockésable elements were introduced.

## Bugs Found

None

## Known Gaps

- State in the README exactly what leaves the machine with and without --include-source.: Documentation content is tech-writer's stage, not testable by an automated QA suite. Flagging for tech-writer: without --include-source, only the site model (nodes/edges/layers/verdicts), findings with snippet stripped, and the rules pack are sent; with it, additionally at most 40 .ts/.js files named in error findings (most error findings first, then path ascending), with token/key-shaped strings redacted.
- Keep the pnpm-lock.yaml diff limited to the saturday-atlas importer's entries.: A lockfile diff-scope check, not a unit/integration test. Developer verified it this session (56 insertions, 0 deletions, saturday-atlas importer plus @anthropic-ai/sdk entries only); devops-engineer re-checks pre-merge per their own task list.
- Use adaptive thinking and streaming, max_tokens 8000, a 120-second request timeout, and the SDK's own 2 retries.: The literal request-construction values (max_tokens, thinking mode, timeout, unmodified SDK retry default) live in anthropic-review-provider.ts's buildRequestParams/sendRequest, which only the real SDK client exercises. Per the developer's own note and the spec's Definition of Done, verifying the adapter's real request shape against a live Anthropic account is an explicit human follow-up, not an automated QA task — automated coverage here is intentionally limited to the structural checks in review-boundary.test.ts (a timeout is configured; no hand-rolled for/while retry loop exists).
- Never let the API key appear in ... any error message.: security-reviewer's LOW finding: classifyError() passes a third-party SDK error message to stderr unscrubbed. No exploit path exists in the current SDK's error shapes and no automated test covers this specific sub-path; closing it would need classifyError's reason routed through review/redact.ts first, which is a source change outside this QA pass's fix-a-discovered-bug scope.

## Notes for Tech Writer

- Exact data-flow statement for the README: without --include-source, the provider receives the full site model (nodes, edges with layer/verdict, findings with their snippet field stripped), the preset name, and the rules pack — never any raw source line. With --include-source, it additionally receives the text of at most 40 .ts/.js files named in error findings (most error findings first, then path ascending), each pre-redacted by review/redact.ts (token/key-shaped strings replaced with [redacted]).
- Call out explicitly that Finding.snippet (the literal source line a rule fired on) is never sent to the provider, with or without --include-source — this was a Critical security fix this feature shipped (findingsWithoutSourceSnippets in anthropic-review-provider.ts), and the README's trust-boundary statement should not leave readers thinking 'no source without --include-source' contradicts findings still being sent.
- Note that --rules documents are not passed through review/redact.ts — only --include-source file content is. Worth one sentence in the README so a user doesn't assume --rules gets the same redaction treatment.
