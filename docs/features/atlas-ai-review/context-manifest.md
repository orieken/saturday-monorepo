# Context Manifest: atlas-ai-review

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `packages/saturday-atlas/src/cli.ts` — Current parseArgs dispatch for `scan`/`init` and their exit-code conventions (2 for usage/ConfigError); the new `review <dir> --out <file>` subcommand with its own exit codes (3/4/5) must extend this pattern, not invent a parallel one.
- `packages/saturday-atlas/src/domain/model.ts` — Atlas/AtlasNode/AtlasEdge/Finding — the exact shape the review input is built from, and the domain-layer file the new ReviewProvider interface must sit alongside per the Provider acceptance criteria.
- `packages/saturday-atlas/src/domain/rules.ts` — Smell-table domain logic (GOD_PAGE_MEMBER_LIMIT, judgeDirection, etc.) — the source of the default 'Atlas layer and smell tables' half of the shipped rules pack.
- `packages/saturday-atlas/src/config/presets.ts` — Preset type and the three shipped presets (saturday/page-object/playwright-fixtures); the review input must always send 'the preset', so the adapter needs this exact shape.
- `packages/saturday-atlas/src/report/render.ts` — Current renderAtlasPage entry point that embeds the Atlas JSON into the HTML template; the review panel has to be threaded through this same function.
- `packages/saturday-atlas/src/report/template.ts` — The HTML/CSS/JS template string the report renders into; the new review panel markup must be added here under the textContent-only, one-source-line-per-claim rendering constraint.
- `packages/saturday-atlas/tests/config-trust-boundary.test.ts` — Existing forbidden-token boundary-test pattern (no eval/require/fetch/network in config files) — the template to copy for the new test enforcing 'only the adapter imports @anthropic-ai/sdk' and for a key-never-printed check.
- `packages/saturday-atlas/package.json` — Current dependency set (no SDK yet) and build/test scripts; adding @anthropic-ai/sdk here is exactly what the pnpm-lock.yaml importer-scoping acceptance criterion is checking against.
- `packages/saturday-atlas/README.md` — Existing doc structure and voice; the spec requires this file state what leaves the machine with and without --include-source, and record the measured manual-run cost.
- `DOMAIN_DICTIONARY.md` — Lines 122-145, Section 8 (Saturday Atlas / Site Model Graph) — the Bounded Context this feature extends. The spec's Domain Language table (Review, Rules pack, Rule id, Review input, Provider) are new terms that belong in this section before merge, per the Ubiquitous Language guardrail. Range-read only this section; the file predates and extends beyond it.

## Token Budget

- **Status**: OK — ~18087 tokens, 15.1% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `packages/saturday-atlas/src/cli.ts` | 3442 | 860 |
| `packages/saturday-atlas/src/domain/model.ts` | 2086 | 521 |
| `packages/saturday-atlas/src/domain/rules.ts` | 7729 | 1932 |
| `packages/saturday-atlas/src/config/presets.ts` | 3987 | 996 |
| `packages/saturday-atlas/src/report/render.ts` | 501 | 125 |
| `packages/saturday-atlas/src/report/template.ts` | 25917 | 6479 |
| `packages/saturday-atlas/tests/config-trust-boundary.test.ts` | 596 | 149 |
| `packages/saturday-atlas/package.json` | 1126 | 281 |
| `packages/saturday-atlas/README.md` | 9948 | 2487 |
| `DOMAIN_DICTIONARY.md` | 17031 | 4257 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `apps/ye-olde-magic-shop/** — different Bounded Context (Expedition Planning); only appears in the spec as the manual-run cost-benchmark subject, not code this feature changes.`
- `packages/saturday-atlas/fixtures/** — Atlas's own scanned-suite fixtures, used to test the scanner itself; unrelated to building the review feature.`
- `packages/saturday-atlas/src/scan/scanner.ts, program.ts, class-index.ts, dependencies.ts, source-files.ts, text-smells.ts — scan internals. The AC requires `scan` stay network-free and otherwise unchanged, so these are a boundary to respect, not a surface this feature touches.`
- `packages/saturday-atlas/src/config/schema.ts, matchers.ts, detect.ts, layer-map.ts, init.ts — config-loading internals not touched by review; the review input only needs the resolved Preset shape, already covered by presets.ts.`
- `.github/workflows/** and other CI config — change-surface exclusion: no CI/infra change is in scope for this slice per the intake claim's path allowlist (packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-ai-review/**).`
- `docs/features/atlas-ci/analysis.md, atlas-page-test/analysis.md, atlas-presets/analysis.md, atlas-type-resolver/analysis.md — checked for prior-delivery lessons in this Bounded Context (step 6); none of the four has a retrospective.md, so there is nothing to pull forward.`
