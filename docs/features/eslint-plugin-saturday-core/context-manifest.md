# Context Manifest: eslint-plugin-saturday-core

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `.claude/factory/claims/eslint-plugin-saturday-core.md` — The intake order itself: exact scope paths, acceptance criteria, and budget for this slice (1a only) — the analyst must not expand into slice 1b/2/3 work.
- `features/eslint-plugin-saturday.md` — The pinned spec (digest verified: sha256 89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c matches). Read in full — Domain Language, Who finds what, Slices, the slice 1a Package/Rules/Benchmark-harness subsections, Edge Cases, NFRs, Test Approach and Decisions all apply to this order.
- `packages/saturday-atlas/src/review/rules-pack.ts` — Lines 29-55 (ATLAS_LAYERS_AND_SMELLS) are the authoritative definition of the `test-bypasses-model` and `assertion-in-model` rule ids and severities this package must share names with, per the spec's Decisions: 'Rules that Atlas also reports keep Atlas's rule id.'
- `packages/saturday-atlas/scripts/run-benchmarks.mjs` — Existing, working benchmark-harness pattern (scan each suite, match expected.json entries by rule + nodes/file/marker, write RESULTS.md, always exit 0) that this slice's own `benchmark` script must follow against the same benchmarks/ suites — an explicit, spec-documented context crossing, not a guess.
- `packages/saturday-atlas/benchmarks/README.md` — Describes the six suites (styles, presets, before/after pairs) the new harness must run ESLint over, and why Atlas misses what it misses today — context for writing the id-to-rule mapping table in the spec's Benchmark harness section.
- `packages/saturday-atlas/benchmarks/playwright-pom/expected.json` — One concrete expected.json (id/rule/file/marker/nodes shape) to model how benchmark ids map to findings; the other suites use the same shape so are pruned as redundant.
- `packages/saturday-playwright/package.json` — Template for a new workspace TS package in this monorepo: ESM exports map, tsup build script, vitest test script, peerDependencies style — the new eslint-plugin-saturday package.json should match this shape, substituting its own eslint peer dependency.
- `packages/saturday-playwright/tsconfig.json` — Companion tsconfig template (target/module/moduleResolution, strict, outDir) for the new package.
- `package.json` — Root workspace scripts (`lint`, `test`, `build` via `pnpm -r`) and the pinned `packageManager` (pnpm@10.12.1) the new package must fit into without altering.
- `DOMAIN_DICTIONARY.md` — Lines ~125-141 already define 'Layer' and 'Preset' for Atlas's site-model ranks (Test/Site/Flow/Page/Partial/Element, and the saturday/page-object/playwright-fixtures presets) — a naming collision with this spec's own 'Layer' (test/model/ignore) and 'Preset' (recommended/page-object/cypress/webdriverio) terms. Same words, different meanings in two tools; the analyst should flag this explicitly rather than let it read as a contradiction.

## Token Budget

- **Status**: OK — ~13191 tokens, 11.0% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `.claude/factory/claims/eslint-plugin-saturday-core.md` | 2014 | 503 |
| `features/eslint-plugin-saturday.md` | 14843 | 3710 |
| `packages/saturday-atlas/src/review/rules-pack.ts` | 3860 | 965 |
| `packages/saturday-atlas/scripts/run-benchmarks.mjs` | 4497 | 1124 |
| `packages/saturday-atlas/benchmarks/README.md` | 5329 | 1332 |
| `packages/saturday-atlas/benchmarks/playwright-pom/expected.json` | 3163 | 790 |
| `packages/saturday-playwright/package.json` | 1089 | 272 |
| `packages/saturday-playwright/tsconfig.json` | 398 | 99 |
| `package.json` | 558 | 139 |
| `DOMAIN_DICTIONARY.md` | 17031 | 4257 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `apps/ye-olde-magic-shop/** (slice 3 scope per the Slices table and this order's own scope paths — not touched by slice 1a; change-surface and bounded-context exclusion)`
- `intake/golden-lint-and-exemplars.md (the superseded order this feature eventually replaces, but only at slice 3 — site-file-names and GOLDEN.md are out of scope here)`
- `packages/saturday-atlas/src/scan/text-smells.ts and packages/saturday-atlas/src/report/template.ts (Atlas internals unrelated to the two shared rule ids this slice needs)`
- `packages/saturday-atlas/benchmarks/cypress-modules/**, wdio-getters/**, unstructured/**, agent-generated/** (same expected.json shape as playwright-pom, already pinned; redundant)`
- `docs/writing-docs.md and .claude/skills/document-feature/SKILL.md (tech-writer-stage concern per the Documentation and demo section, not the analyst's)`
- `shared/knowledge/, .claude/knowledge/, docs/adrs/ — none of these directories exist in this worktree, so no Knowledge Items or ADRs were available to map`
