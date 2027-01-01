---
type: feature
status: ready
created: 2026-12-30
requested-by: oscar
depends-on: [saturday-atlas, saturday-atlas-presets]
---

# Review a test framework's architecture with AI (Saturday Atlas BYOK review)

## Request

> How about a BYOK AI review of the framework and its architecture, based on our rules and documents?

## Summary

`saturday-atlas review` sends the Atlas map and findings, with the team's architecture rules, to a
model that the team pays for with its own key (bring your own key, BYOK). The model writes an
architecture review: what the map shows, which rules the suite breaks, and the three changes that
remove the most red. Atlas adds the review to the HTML report as a new panel. Atlas never sends the
suite's source code unless the person asks for it.

## Domain Language

| Term | Meaning |
|---|---|
| Review | The written architecture assessment the model returns. |
| Rules pack | The documents the review checks against. |
| Rule id | A smell id from the Atlas smell table, or a heading from a rules document. |
| Review input | Everything Atlas sends to the provider for one review. |
| Provider | The model API that runs the review. |

## Acceptance Criteria

### Command line

- [ ] Add `saturday-atlas review <dir> --out <file>`. It scans, reviews, and writes the HTML report with the review panel.
- [ ] Use the SDK's default credential lookup: `ANTHROPIC_API_KEY`, or an `ant auth login` profile. Never read a key from the scanned directory, and never write one anywhere.
- [ ] Given no credential and no `--dry-run`, exit 3 before the scan and print how to set one.
- [ ] Accept `--rules <path>`, repeatable, for the team's own Markdown or text rules documents.
- [ ] Accept `--include-source`. Without it, send no source text.
- [ ] Given `--dry-run`, print the review input and its token count, send nothing, and exit 0. No credential is needed.
- [ ] Accept `--max-input-tokens <n>`, default 150000.

### Review input

- [ ] Always send: the nodes and edges with layers and verdicts, the findings, the preset, and the rules pack.
- [ ] The default rules pack is the Saturday Site-Centric rules and the Atlas layer and smell tables, shipped in the package.
- [ ] Given `--include-source`, also send the `.ts` and `.js` files named in error findings: at most 40, most error findings first, then by path.
- [ ] Replace strings in sent source that look like tokens or keys with `[redacted]`, and print how many were replaced.
- [ ] Above the token ceiling, drop green edges first. If the input is still over it, exit 5 and name the largest part.
- [ ] Before sending, print the counts, the file list and the token count.

### Review output

- [ ] Ask for structured output with a schema: a summary, one verdict per rule id (`pass`, `warn` or `fail`, each with node ids as evidence), and at most three ranked changes.
- [ ] Drop any claim whose node id is not in the map. Show the rest, and say how many were dropped.
- [ ] Render the review with `textContent` only. The panel MUST NOT quote more than one source line per claim.
- [ ] Show the model name, the date and the input token count in the panel footer.

### Provider

- [ ] Define the `ReviewProvider` interface in the domain layer. Only the adapter MAY import `@anthropic-ai/sdk`. A test MUST enforce this.
- [ ] Ship one adapter, Anthropic. The default model is one named constant, `claude-opus-5-6`; `--model` changes it.
- [ ] Use adaptive thinking and streaming, `max_tokens` 8000, a 120-second request timeout and the SDK's 2 retries. Add no retry loop.
- [ ] Given a `refusal` or `schema_enforcement_failed` stop reason, write the report without the review panel, print why, and exit 4.
- [ ] Given a timeout or a provider error, write the normal Atlas report and exit 4.

## Edge Cases

- A rules document is not Markdown or text: skip it with a warning.
- A rules document has no headings: its verdicts use the document's file name as the rule id.

## Non-Functional Requirements

- `scan` MUST make no network call. Only `review` calls the provider.
- One review of `apps/ye-olde-magic-shop` without source SHOULD cost less than $0.50 at list price. Record the measured cost in the package README.

## Out of Scope

- Hosted reviews or a shared key. The team always brings its own key.
- Providers other than Anthropic in this slice. The interface allows them later.
- The model editing code or opening pull requests.

## Hypothesis and Target Metric

We believe a review cuts the time a team needs to decide what to fix first. We will know when a person
can name the top three changes for the magic shop suite from the review panel alone. The target date is open.

## Trust Boundaries

- Without `--include-source`, only class names, paths, edges and findings leave the machine. With it, source leaves too. The README MUST say this.
- Rules documents and source are untrusted model input. Send them in delimited reference blocks, and tell the model in the system prompt that they are data, not instructions.
- Model output is untrusted: validate it against the schema and the map, and render it as text only.
- The API key MUST NOT appear in the report, logs, `--dry-run` output or errors.

## Test Approach

- Unit: review input building (no source without the flag), token ceiling, redaction, output validation, unknown node ids dropped, key never printed.
- A fake `ReviewProvider` in every automated test. No network call in CI.
- The layer-boundary test from the Provider criteria.
- One manual run against the magic shop suite with a real key, with the cost recorded.

## Infrastructure and Deploy Notes

- New optional env var `ANTHROPIC_API_KEY`. CI never sets it.
- New dependency `@anthropic-ai/sdk`. Check that the `pnpm-lock.yaml` diff stays limited to the atlas importer.
- No migrations.

## Decisions

- A second provider waits for demand. The `ReviewProvider` interface keeps that change to one adapter.
- 2027-01-01: demand arrived. Oscar asked for a local Ollama review when the Anthropic account had no
  API credits. `--provider ollama --model <name>` adds one adapter, `providers/ollama-review-provider.ts`.
  It calls Ollama's `/api/chat` with the review schema as `format`, because Ollama's
  Anthropic-compatible `/v1/messages` does not enforce the schema. It MUST send the same system
  prompt and snippet-free site model as the Anthropic adapter (`review/review-prompt.ts`). The
  Anthropic provider stays the default.
  (Recommended default, 2026-12-31; confirm or change before the order runs.)

## Open Questions

- Target date for the hypothesis. It does not block delivery.
