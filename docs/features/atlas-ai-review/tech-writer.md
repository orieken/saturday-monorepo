# Documentation Report: atlas-ai-review

---
feature: "atlas-ai-review"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md Section 8"
domain_terms: ["Review", "Rules pack", "Rule id", "Review input", "Provider", "Atlas", "Preset", "Finding", "Verdict"]
files_touched: ["packages/saturday-atlas/README.md"]
issue_refs: ["intake/atlas-ai-review", "features/saturday-atlas-ai-review.md"]
linked_adrs: []
linked_kis: []
---

## Status: PASS

## Summary

`packages/saturday-atlas/README.md` gets a new `## Review` section documenting the `saturday-atlas
review <dir>` subcommand: its flags (`--out`, `--rules`, `--include-source`, `--dry-run`,
`--max-input-tokens`, `--model`), how it resolves a credential and what it does with none, and a
verbatim trust-boundary statement of exactly what leaves the machine with and without
`--include-source` — including that a finding's quoted source line is never sent and that
`--rules` documents are not redacted the way `--include-source` files are, both per qa-report.md's
Notes for Tech Writer. The `## Exit codes` table is extended with `review`'s own codes (3, 4, 5)
alongside the existing `scan`/`init` codes. The measured manual-run cost against
`apps/ye-olde-magic-shop` is left as an explicit, clearly marked pending placeholder, per the
spec's Definition of Done and the analyst's Tech Writer Task #3 — no number is invented.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or inside
  `packages/saturday-atlas/`, consistent with every prior `saturday-atlas` delivery's own
  tech-writer report (most recently `atlas-presets`). This feature does not introduce one.
- [x] **README.md** — `packages/saturday-atlas/README.md` updated: new `## Review` section (usage
  example, flags table, `### Credentials`, `### What leaves the machine`, `### Review output`,
  `### Cost`) inserted between `## Use` and `## Exit codes`; the `## Exit codes` table extended
  with rows for codes 3, 4 and 5 and the existing rows 0–2 reworded to cover both commands.

### Update if Applicable

- [ ] **API documentation** — N/A. No HTTP or OpenAPI surface; `review` is a CLI subcommand,
  covered under README.md above.
- [x] **Configuration docs** — Covered: every new flag (`--rules`, `--include-source`,
  `--dry-run`, `--max-input-tokens`, `--model`) is documented in the new flags table, with its
  default where one exists. No new `atlas.config.json` keys were added by this feature.
- [x] **Architecture Decision Record** — No new ADR written. `architecture-notes.md` (already
  persisted to `docs/features/atlas-ai-review/architecture-notes.md` once the pipeline completes)
  already records this feature's structural decisions — the `ReviewProvider` domain boundary, the
  adapter-only SDK import fitness function, the token-budget and redaction design — each with
  rationale. This repository has no `docs/adr/` directory and no ADR convention anywhere in it
  (consistent with every prior `saturday-atlas` delivery's own tech-writer report); a separate ADR
  would only duplicate architecture-notes.md.
- [x] **Getting started / setup guides** — Covered inline: the new `### Credentials` subsection is
  the setup guide a user needs (`ANTHROPIC_API_KEY` or `ant auth login`, and what happens with
  neither). No separate guide file was warranted for one environment variable.
- [ ] **Migration guides** — N/A. No breaking change. `review` is a new, additive subcommand;
  `renderAtlasPage`'s optional second `review` parameter (implementation-notes.md's Interface
  Design) doesn't change `scan`'s existing call or output.

### Code-Level Docs

- [x] Verified against the source: `src/domain/review.ts`, `src/review/redact.ts`,
  `src/review/token-budget.ts`, `src/review/rules-pack.ts`, and
  `src/providers/anthropic-review-provider.ts` each already carry a module- or function-level
  comment stating the invariant a reader can't see from the name alone (the adapter-only SDK-import
  boundary, why `hasCredential()` is async, why token counting is a local estimate and never a
  remote call, why `Finding.snippet` is stripped before every send). These match the project's
  existing doc-comment convention in `packages/saturday-atlas/src` — no changes needed.
- [ ] No new exported function lacks a name that reveals its intent; none needed a comment added.

## Acceptance Criteria Documentation Coverage

- [x] `review <dir> --out <file>` scans, reviews, and writes the HTML report with the panel —
  `## Review` intro paragraph and flags table.
- [x] Credentials resolved only via the SDK's default lookup (`ANTHROPIC_API_KEY` or
  `ant auth login`); never read from the scanned directory; never written/logged/printed —
  `### Credentials`.
- [x] No credential and no `--dry-run` exits 3 before scanning, with setup instructions printed —
  `### Credentials` and `## Exit codes` row 3.
- [x] Repeatable `--rules <path>`, rule id from heading or file name, non-Markdown/text files
  skipped with a warning — flags table.
- [x] `--include-source` gates all source text; without it, no source code leaves the machine —
  `### What leaves the machine`, first two paragraphs.
- [x] `--dry-run` prints the review input and token count, sends nothing, exits 0, needs no
  credential — flags table and `## Exit codes` row 0.
- [x] `--max-input-tokens`, default `150000` — flags table.
- [x] Nodes/edges/layers/verdicts, findings, preset, and rules pack always sent — `### What leaves
  the machine`, first paragraph.
- [x] Default shipped rules pack (Site-Centric rules, Atlas layer/smell tables) — referenced by
  pointing at this same README's existing `## Layers` and `## Smells` sections rather than
  duplicating their content.
- [x] `--include-source` file selection: at most 40, most error findings first then by path —
  `### What leaves the machine`, third paragraph.
- [x] Token/key-shaped strings redacted before send, with printed count; `--rules` documents are
  *not* redacted — `### What leaves the machine`, third paragraph (per qa-report.md's explicit
  note that this needed one sentence so a user doesn't assume otherwise).
- [x] Token ceiling: drop green edges first; still-over exits 5 naming the largest part — `###
  Review output`, last paragraph, and `## Exit codes` row 5.
- [x] Pre-send printing of counts, file list, and token count — `### What leaves the machine`,
  last paragraph.
- [x] Structured output shape: summary, one verdict per rule id with node-id evidence, up to three
  ranked changes — `### Review output`, first paragraph.
- [x] Unknown-node-id claims dropped, with a printed drop count — `### Review output`, first
  paragraph.
- [x] `textContent`-only rendering, at most one quoted source line per claim — `### Review output`,
  second paragraph.
- [x] Footer shows model name, date, input token count — `### Review output`, second paragraph.
- [x] Default model `claude-opus-5-6`, overridable by `--model` — flags table.
- [x] Refusal/schema-failure and timeout/provider-error both write the panel-less report and exit 4
  — `### Review output`, third paragraph, and `## Exit codes` row 4.
- [x] Never let the API key appear in report, logs, `--dry-run` output, or errors — `###
  Credentials`, second sentence.
- [x] Measured manual-run cost recorded in the README — `### Cost`, marked **pending** rather than
  invented, per the Definition of Done's explicit human follow-up.
- [ ] `ReviewProvider` lives in the domain layer and only the adapter imports the SDK, enforced by a
  test — this is an architectural/test claim, not a user-facing README claim; it is documented in
  architecture-notes.md and implementation-notes.md, not restated here.
- [ ] Every automated test uses a fake provider; CI makes no network call and sets no key — a CI/QA
  claim, not a README claim; no `.github/workflows/**` change was needed (devops-engineer's own
  task), so no CI-facing doc change was warranted either.
- [ ] `pnpm-lock.yaml` diff stays scoped to the `saturday-atlas` importer — a pre-merge diff check
  (developer- and devops-verified per implementation-notes.md and qa-report.md), not documentation.

## Known Issues / Follow-ups

- **Measured manual-run cost is a placeholder.** `### Cost` states this explicitly rather than
  inventing a number: a person must run `review` once against `apps/ye-olde-magic-shop` with a real
  credential and record the result, per the spec's Definition of Done. Until then, the spec's
  "under $0.50" target is unverified, not confirmed.
- **`DOMAIN_DICTIONARY.md` Section 8 was not updated** with entries for Review, Rules pack, Rule
  id, Review input, or Provider, though the analyst's own `domain_terms` list names them.
  `architecture-notes.md` flagged this file as outside this claim's declared scope paths
  (`packages/saturday-atlas/**`, `pnpm-lock.yaml`, `docs/features/atlas-ai-review/**`); the
  developer left it untouched per `approval-gates.md`'s out-of-boundary-write gate
  (implementation-notes.md's Deviations), and this report leaves it untouched for the same reason.
  Needs a human "approve file write" decision, or a follow-up claim scoped to include it.
- **`docs/features/README.md` (the delivered-features index) was not given a row for
  `atlas-ai-review`.** That file sits outside this claim's scope paths too — it is a sibling of
  `docs/features/atlas-ai-review/**`, not inside it — so adding a row is the same
  out-of-boundary-write case as the dictionary above, not an oversight. Needs the same human
  decision once this feature ships.
- **No `CHANGELOG.md` exists anywhere in this repository** (root or package-level), consistent with
  every prior `saturday-atlas` delivery. This feature did not introduce one.
- security-reviewer's LOW finding (raw SDK error text surfaced to stderr unscrubbed) and INFO
  finding (`--rules` documents not redacted) are implementation-level residual gaps, not
  documentation gaps. The INFO finding is now user-facing documented behavior (`### What leaves the
  machine`'s explicit "`--rules` documents are not redacted" sentence) rather than a hidden one; the
  LOW finding has no README-visible flag or behavior to document.

## Files Changed By This Report

- `packages/saturday-atlas/README.md` — new `## Review` section (`### Credentials`, `### What
  leaves the machine`, `### Review output`, `### Cost`) between `## Use` and `## Exit codes`; `##
  Exit codes` table extended with rows for codes 3, 4, and 5, and rows 0–2 reworded to cover both
  `scan` and `review`.