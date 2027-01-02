# Context Manifest: magic-shop-playwright-lint

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `apps/ye-olde-magic-shop/package.json` — Target for the new lint script and eslint/eslint-plugin-playwright devDependencies; scripts field is picked up automatically by the root `pnpm -r lint` aggregation, so no other wiring is needed here.
- `apps/ye-olde-magic-shop/lib/site/login.page.ts` — Contains the no-networkidle error (line 17, `waitUntil: 'networkidle'`) and a no-wait-for-timeout warning (line 25) that the AC requires fixing in code, not by config.
- `apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts` — Contains the 2 prefer-web-first-assertions errors (lines 29 and 50: `expect(name).toBeTruthy()` on an already-resolved `innerText()` value) the AC requires fixing in code.
- `apps/ye-olde-magic-shop/lib/site/account.page.ts` — Two no-wait-for-timeout warnings (lines 27, 56) — per AC these stay warnings unless a real wait condition is known; also demonstrates the mixed page/lib code style the relaxed `lib/**` config must still lint sanely.
- `.github/workflows/packages.yml` — build-and-test job is where the new 'Lint ye-olde-magic-shop' step must be added; existing steps show the pnpm --filter invocation pattern to match.
- `apps/ye-olde-magic-shop/tsconfig.json` — Defines the project's own include scope (tests/, features/, lib/) that the new ESLint flat config's file globs and parserOptions should mirror.
- `package.json` — Workspace root script `lint: pnpm -r lint` is the existing fitness-function hook the new per-package lint script plugs into; also confirms there is no root-level ESLint config to conflict with.
- `packages/saturday-playwright-k6-exporter/.eslintrc.cjs` — Only existing in-repo ESLint config in the monorepo; shows prior plugin/parser naming conventions even though it predates ESLint 9 flat config and is not itself a flat-config template.

## Token Budget

- **Status**: OK — ~3898 tokens, 3.2% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `apps/ye-olde-magic-shop/package.json` | 2295 | 573 |
| `apps/ye-olde-magic-shop/lib/site/login.page.ts` | 1170 | 292 |
| `apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts` | 2401 | 600 |
| `apps/ye-olde-magic-shop/lib/site/account.page.ts` | 1807 | 451 |
| `.github/workflows/packages.yml` | 6453 | 1613 |
| `apps/ye-olde-magic-shop/tsconfig.json` | 603 | 150 |
| `package.json` | 558 | 139 |
| `packages/saturday-playwright-k6-exporter/.eslintrc.cjs` | 322 | 80 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `pnpm-lock.yaml — large generated file; AC scope is only that its diff stays limited to the magic-shop importer and new packages, not its full contents`
- `apps/ye-olde-magic-shop/tests/map.spec.ts — no-wait-for-timeout warning only, not a required fix`
- `apps/ye-olde-magic-shop/tests/reagent-map-pan-zoom.spec.ts — no-wait-for-timeout warning only, not a required fix`
- `apps/ye-olde-magic-shop/tests/example.spec.ts — no-conditional-in-test warning only, not a required fix`
- `apps/ye-olde-magic-shop/tests/heatmap.spec.ts — no-conditional-in-test warnings only, not a required fix`
- `apps/ye-olde-magic-shop/tests/reagent-map-feature-flag.spec.ts — no-conditional-in-test warnings only, not a required fix`
- `apps/ye-olde-magic-shop/features/support/snippets/ts-snippets-syntax.js — spec explicitly says to ignore it; does not parse as a module`
- `packages/saturday-cucumber-otel-formatter/.eslintrc.js — same legacy-config precedent already covered by the pinned k6-exporter .eslintrc.cjs, redundant to pin both`
- `docs/features/leaflet-package-tests/, golden-workspace-packages/, ui-suite-real-chrome/, golden-test-ids/, golden-site-file-names/, reagent-map-ui-tests/, reagent-map-api-tests/ — prior deliveries in the same 'Test Automation' bounded context (confirmed via DOMAIN_DICTIONARY.md), but none has a retrospective.md, so there are no retrospective lessons to carry forward`
