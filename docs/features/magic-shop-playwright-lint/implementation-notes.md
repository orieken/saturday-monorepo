---
feature: "magic-shop-playwright-lint"
bounded_context: ""
domain_terms: ["Test Automation"]
files_touched: ["apps/ye-olde-magic-shop/eslint.config.mjs", "apps/ye-olde-magic-shop/package.json", "apps/ye-olde-magic-shop/lib/site/login.page.ts", "apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts", "pnpm-lock.yaml"]
issue_refs: ["intake/magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: magic-shop-playwright-lint

## Files Created

- apps/ye-olde-magic-shop/eslint.config.mjs

## Files Modified

- apps/ye-olde-magic-shop/package.json
- apps/ye-olde-magic-shop/lib/site/login.page.ts
- apps/ye-olde-magic-shop/features/step_definitions/inventory.steps.ts
- pnpm-lock.yaml

## Files Deleted

None

## Interface Design

- apps/ye-olde-magic-shop/eslint.config.mjs default export: ESLint 9 flat config array — strict eslint-plugin-playwright flat/recommended on tests/**, relaxed (test()-block-only rules off, no-skipped-test always kept enabled) on features/** and lib/**, ts parser via typescript-eslint on all three globs, features/support/snippets/ts-snippets-syntax.js ignored
- apps/ye-olde-magic-shop/package.json scripts.lint: "eslint tests features lib" — picked up by root `pnpm -r lint`

## Named Refactoring Log

None

## Self-Review Checklist

- [x] Every public method has an intention-revealing name
- [x] No function exceeds 30 LOC
- [x] Cyclomatic complexity < 7 on all new/changed functions
- [x] No primitive obsession — Not applicable — changes are lint config and two small assertion/wait fixes, no new domain types
- [x] No feature envy
- [x] No magic numbers or strings — Rule-name strings in testBlockOnlyRules are ESLint rule IDs, not magic values
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — eslint.config.mjs and lint script are tooling-layer per architecture-notes.md, cross no Clean Architecture boundary

## Simple Design Verification

- [x] Passes the tests — lint: 0 errors/17 warnings/exit 0; test:bdd: 16/16 scenarios, 85/85 steps passed; test:e2e (chromium): 35/35 passed
- [x] Reveals intention — testBlockOnlyRules named for what it disables and why (comment); not.toBeEmpty() and waitFor() read as intent, not incidental waits
- [x] No duplication — flat/recommended rules spread once and reused for both the strict and relaxed rule sets
- [x] Fewest elements — No speculative shared-config package introduced even though future apps could reuse this pattern, per YAGNI

## Key Decisions

- Added typescript-eslint (^8.79.0) as a devDependency, beyond the two dependencies analysis.md listed: eslint-plugin-playwright's flat/recommended alone cannot parse .ts syntax (interfaces, type annotations) — every file failed with 'Parsing error: Unexpected token' until a TS-aware parser was wired in via languageOptions.parser. This was a gap in analysis.md's New Dependencies list; documented here as a deviation.
- Removed playwright/no-skipped-test from the relaxed-config off-list that architecture-notes.md's Developer Handoff Notes did not explicitly enumerate but the same document's Fitness Functions section requires stay live: AC4 and architecture-notes.md both single out no-skipped-test as never-silenceable (approval gate 9). My first draft followed the generic 'turn off test()-block-only rules' instruction too literally and included it; verified via `eslint --print-config` on inventory.steps.ts that it now resolves to warn (1), not off (0), on features/** too, matching tests/**.
- login.page.ts navigate() fix: replaced waitUntil: 'networkidle' with a plain goto() followed by waiting for the email-input test id: login() immediately fills email-input right after navigate() returns, so that element's readiness is the real precondition, not an unrelated network-idle heuristic. Before: incidentally caught a page that never reaches network idle. After: directly catches the login page failing to render its email input, a strictly more relevant failure for this page object's purpose — not a weaker check. Every scenario that passed under networkidle still passes, since a page that reached network idle already had email-input rendered.
- inventory.steps.ts: replaced expect(name).toBeTruthy() on a resolved innerText() string with await expect(locator).not.toBeEmpty() directly on the locator, in both affected steps: toBeTruthy() on an already-resolved one-shot innerText() read cannot retry, so it could miss a product name that renders empty then fills in after a retry-able delay. not.toBeEmpty() auto-retries against the live DOM. Before: could pass even on a slow/flaky render if the one-shot read happened to catch non-empty text once. After: catches a product name that never renders — strictly more coverage, no assertion removed (the price format check is untouched).

## Deviations from Analysis

- analysis.md New Dependencies (eslint, eslint-plugin-playwright only): typescript-eslint (^8.79.0) was also required as a devDependency so the flat config could parse TypeScript syntax at all — without it every .ts file in tests/, features/, and lib/ failed to parse. Added as a third devDependency; pnpm-lock.yaml diff verified to stay limited to the ye-olde-magic-shop importer and the new eslint/eslint-plugin-playwright/typescript-eslint packages plus their transitive deps.

## Dependencies Added

- `eslint` ^9.39.5 — Required by analysis.md — ESLint 9 flat-config engine for the new lint script
- `eslint-plugin-playwright` ^2.12.3 — Required by analysis.md — supplies flat/recommended and the individual playwright/* rules
- `typescript-eslint` ^8.79.0 — Not in analysis.md; added because eslint-plugin-playwright's flat/recommended has no TypeScript parser of its own, and every .ts file in tests/, features/, lib/ failed with a parse error without one. Used only for its parser export (tseslint.parser); no @typescript-eslint/* rules were enabled, keeping scope to what this chore needs.

## Notes for QA

- pnpm --filter @orieken/ye-olde-magic-shop run lint exits 0 with 0 errors, 17 warnings (matches the measured baseline's warning count exactly).
- Verified test:bdd (cucumber-js) against a running dev server (`pnpm run dev`, needs apps/mock-api + vite on :8000/:8001): 16 scenarios, 85 steps, all passed — including the two inventory.steps.ts scenarios and the login steps that exercise the changed files.
- Verified test:e2e (`playwright test --project=chromium`) against the same dev server: 35 tests, all passed.
- Before running either suite, the workspace packages this app depends on need building first (saturday-core, saturday-cucumber, saturday-playwright-cesium, saturday-playwright-heatmap, saturday-k6-redaction-basic, saturday-playwright-k6-exporter, saturday-cucumber-otel-formatter, saturday-playwright-leaflet) — this is a pre-existing monorepo build-order requirement, unrelated to this change, already handled by CI's explicit build steps in packages.yml.
- apps/mock-api/data/orders.json was reverted after the e2e run wrote a test order into it — that file is a stateful fixture the checkout test mutates at runtime, not a source change; do not expect a diff there.
- Per the Test Repair Contract, the two remaining real fixes (login.page.ts, inventory.steps.ts) are strict coverage improvements, not weakenings — see keyDecisions for the explicit before/after statement on each.
- All pre-existing no-wait-for-timeout and no-conditional-in-test warnings (account.page.ts:27,56; login.page.ts's remaining waitForTimeout(500); tests/map.spec.ts; tests/reagent-map-pan-zoom.spec.ts; tests/example.spec.ts; tests/heatmap.spec.ts; tests/reagent-map-feature-flag.spec.ts) were deliberately left untouched — each is a genuine multi-outcome race or has no single knowable wait condition discoverable from surrounding code, per architecture-notes.md's Developer Handoff Notes. Converting any of these without real evidence would violate the Test Repair Contract's no-invented-conditions rule.
- Please verify no assertion was removed/weakened per the contract, and confirm no-skipped-test stays non-zero severity everywhere in eslint.config.mjs (verified via `eslint --print-config features/step_definitions/inventory.steps.ts`, which resolves playwright/no-skipped-test to 1/warn, same as tests/**).

## Notes for DevOps

- Add a 'Lint ye-olde-magic-shop' step to .github/workflows/packages.yml's build-and-test job running `pnpm --filter @orieken/ye-olde-magic-shop run lint`, placed after 'Install dependencies'. Do not add --max-warnings or --quiet — the script must fail only on ESLint errors (exit 1), never on warnings, per AC4 and architecture-notes.md.
- This CI step is itself approval gate 7 (wiring a new fitness function) — the PR needs human approval before merge.
- Optional but recommended by architecture-notes.md: a CI assertion that `eslint --print-config features/step_definitions/inventory.steps.ts` resolves playwright/no-skipped-test to a non-zero severity, to catch any future regression that silences it. I verified this manually (resolves to 1/warn) but did not wire it into CI, since that's devops scope.
- pnpm-lock.yaml diff after `pnpm install` is scoped to apps/ye-olde-magic-shop's importer entry plus the three new packages (eslint, eslint-plugin-playwright, typescript-eslint) and their transitive deps — no existing package's resolved version changed.
