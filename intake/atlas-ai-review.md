---
intake: 1
id: atlas-ai-review
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2026-12-31
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: [atlas-presets]
budget:
  max-attempts: 2
  max-usd: 45
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-ai-review/**]
---

# Review a test framework's architecture with AI in Saturday Atlas

## Request

> How about a BYOK AI review of the framework and its architecture, based on our rules and documents?

## Spec (pinned)

All of `features/saturday-atlas-ai-review.md` (sha256 `b30644ffed3e74da15f9b2eb5185ae71b1b9d563e377963d8aeaa569e53b0f78`). If that file's digest differs,
stop: the spec changed after this order was written. Build on `packages/saturday-atlas/` with the
presets from `atlas-presets` merged.

Settled: one provider (Anthropic) in this slice; a second waits for demand (the spec's Decisions).

## Summary

Add `saturday-atlas review`: it sends the map, findings and rules pack to the team's own Anthropic
account and adds a validated, text-only review panel to the report. No source leaves the machine
without `--include-source`.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec, under Command line, Review input, Review output
      and Provider.
- [ ] Credentials come only from the SDK's default lookup (`ANTHROPIC_API_KEY` or an `ant auth login`
      profile). No key is read from the scanned directory, and none appears in the report, logs,
      `--dry-run` output or errors.
- [ ] `ReviewProvider` lives in the domain layer; only the adapter imports `@anthropic-ai/sdk`, and a
      test enforces it.
- [ ] Every automated test uses a fake `ReviewProvider`. CI makes no network call and sets no key.
- [ ] `scan` makes no network call.
- [ ] The README states what leaves the machine with and without `--include-source`.
- [ ] The `pnpm-lock.yaml` diff stays limited to the atlas importer.
- [ ] The manual run with a real key and its measured cost stay a follow-up for a person; the run
      itself has no key.
