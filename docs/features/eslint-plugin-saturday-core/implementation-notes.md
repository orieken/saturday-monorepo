---
feature: "eslint-plugin-saturday-core"
bounded_context: ""
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call"]
files_touched: ["packages/eslint-plugin-saturday/package.json", "packages/eslint-plugin-saturday/tsconfig.json", "packages/eslint-plugin-saturday/src/meta.ts", "packages/eslint-plugin-saturday/src/index.ts", "packages/eslint-plugin-saturday/src/index.test.ts", "packages/eslint-plugin-saturday/src/settings/layers.ts", "packages/eslint-plugin-saturday/src/settings/layers.test.ts", "packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts", "packages/eslint-plugin-saturday/src/rules/shared/driver-call.test.ts", "packages/eslint-plugin-saturday/src/rules/shared/rule-creator.ts", "packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts", "packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts", "packages/eslint-plugin-saturday/src/rules/assertion-in-model.ts", "packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts", "packages/eslint-plugin-saturday/src/rules/index.ts", "packages/eslint-plugin-saturday/src/configs/build-config.ts", "packages/eslint-plugin-saturday/src/configs/rule-registry.ts", "packages/eslint-plugin-saturday/src/configs/rule-registry.test.ts", "packages/eslint-plugin-saturday/src/configs/recommended.ts", "packages/eslint-plugin-saturday/src/configs/page-object.ts", "packages/eslint-plugin-saturday/src/configs/cypress.ts", "packages/eslint-plugin-saturday/src/configs/webdriverio.ts", "packages/eslint-plugin-saturday/src/test-utils/rule-tester.ts", "packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs", "packages/eslint-plugin-saturday/scripts/run-benchmarks.test.ts", "packages/eslint-plugin-saturday/benchmarks/RESULTS.md", "pnpm-lock.yaml"]
issue_refs: ["eslint-plugin-saturday-core (factory intake, .claude/factory/claims/eslint-plugin-saturday-core.md)"]
linked_adrs: []
linked_kis: []
---

# Implementation Notes: eslint-plugin-saturday-core

## Files Created

- packages/eslint-plugin-saturday/package.json
- packages/eslint-plugin-saturday/tsconfig.json
- packages/eslint-plugin-saturday/src/meta.ts
- packages/eslint-plugin-saturday/src/index.ts
- packages/eslint-plugin-saturday/src/index.test.ts
- packages/eslint-plugin-saturday/src/settings/layers.ts
- packages/eslint-plugin-saturday/src/settings/layers.test.ts
- packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts
- packages/eslint-plugin-saturday/src/rules/shared/driver-call.test.ts
- packages/eslint-plugin-saturday/src/rules/shared/rule-creator.ts
- packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts
- packages/eslint-plugin-saturday/src/rules/test-bypasses-model.test.ts
- packages/eslint-plugin-saturday/src/rules/assertion-in-model.ts
- packages/eslint-plugin-saturday/src/rules/assertion-in-model.test.ts
- packages/eslint-plugin-saturday/src/rules/index.ts
- packages/eslint-plugin-saturday/src/configs/build-config.ts
- packages/eslint-plugin-saturday/src/configs/rule-registry.ts
- packages/eslint-plugin-saturday/src/configs/rule-registry.test.ts
- packages/eslint-plugin-saturday/src/configs/recommended.ts
- packages/eslint-plugin-saturday/src/configs/page-object.ts
- packages/eslint-plugin-saturday/src/configs/cypress.ts
- packages/eslint-plugin-saturday/src/configs/webdriverio.ts
- packages/eslint-plugin-saturday/src/test-utils/rule-tester.ts
- packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs
- packages/eslint-plugin-saturday/scripts/run-benchmarks.test.ts
- packages/eslint-plugin-saturday/benchmarks/RESULTS.md

## Files Modified

- pnpm-lock.yaml

## Files Deleted

None

## Interface Design

- default export of packages/eslint-plugin-saturday/src/index.ts: an ESLint.Plugin-shaped object { meta: {name, version}, rules: {'test-bypasses-model', 'assertion-in-model'}, configs: {recommended, 'page-object', cypress, webdriverio} }
- settings.saturday.layers: { test?: string[]; model?: string[]; ignore?: string[] } consumed by resolveLayer(filename, layers): 'test'|'model'|'ignore'|'other'
- rule option for saturday/test-bypasses-model: { allow?: string[] } (array of driver-call names to exempt)
- isDriverCall(node) / driverCallName(node) in src/rules/shared/driver-call.ts — the shared driver-call predicate slice 1b's raw-locator-in-page will also consume
- src/configs/rule-registry.ts: ALL_PRESETS_RULE_SEVERITIES / RECOMMENDED_ONLY_RULE_SEVERITIES tables + toSaturdayRuleEntries() — the one place slice 2 edits to add a rule to every/one preset

## Named Refactoring Log

- **Extract Function** on `src/rules/assertion-in-model.ts assertionCallName` — A single function checking expect(/.should(/assert.* inline exceeded cyclomatic complexity 7; split into isExpectCall, memberPropertyName, isShouldCall, assertMethodName (each complexity <= 5) composed by assertionCallName (complexity 4).
- **Extract Function** on `src/rules/shared/driver-call.ts isDriverCall` — Separated the 'this.page' member-expression check (isThisPage) and the receiver-name check (isDriverReceiver) out of isDriverCall so each predicate stays small and isDriverCall itself reads as three short branches (complexity 4).

## Self-Review Checklist

- [x] Every public method has an intention-revealing name (no process/handle/manage)
- [x] No function exceeds 30 LOC
- [x] Cyclomatic complexity < 7 on all new functions — Verified by hand per function; highest is driverCallName at complexity 6. No automated complexity gate run yet (devops-engineer/analyze-complexity skill owns that per analysis.md).
- [x] No primitive obsession: domain concepts wrapped in value objects, not raw strings/ints — Layer globs and Layer are typed (LayerGlobs, Layer union); rule severities typed 'error'|'warn'.
- [x] No feature envy: methods use their own class's data more than another's
- [x] No magic numbers or strings: all literals are named constants — Glob defaults and assertion-import sources are named constants/tables; message strings are ESLint's own messageId/data convention, not magic literals.
- [x] Dependency direction verified: nothing in inner layers imports from outer layers — src/rules/shared/* and src/settings/layers.ts (domain) import nothing from src/configs/* or src/index.ts (adapter); verified by reading every import, no dependency-graph tool was available in this session.

## Simple Design Verification

- [x] Passes the tests — 49/49 Vitest tests pass; pnpm --filter @orieken/eslint-plugin-saturday run build/test/benchmark all succeed.
- [x] Reveals intention — Renamed nothing mid-stream; named helpers (isDriverCall, resolveLayer, assertionCallName) directly after the spec's own vocabulary.
- [x] No duplication — One deliberate exception: the gated-rule-id filter (rule in rule-registry && !proposed) is duplicated between scripts/run-benchmarks.mjs and scripts/run-benchmarks.test.ts, so the test can run under plain `pnpm test` without requiring a prior `pnpm build` (run-benchmarks.mjs imports the built dist/ and three devDependency ESLint plugins).
- [x] Fewest elements — No rule-creation framework-on-a-framework; ESLintUtils.RuleCreator used directly via one shared instance.

## Key Decisions

- Added files: ['**/*.js','**/*.mjs','**/*.cjs','**/*.ts','**/*.mts','**/*.cts'] to every preset's flat-config object (src/configs/build-config.ts), not mentioned in architecture-notes.md.: Discovered via the benchmark harness returning 0/0 findings on every suite: ESLint 9 flat config only lints extensions a config object declares via `files`; `.ts` is not one of ESLint's own built-in recognized extensions. Without this, every preset silently linted nothing.
- Rules compute the file's layer from relativeFilename(context.cwd, context.filename) instead of context.filename directly.: context.filename is an absolute filesystem path when ESLint lints real files (confirmed by instrumenting the built plugin against the benchmark suites), but the spec's layer globs ('tests/**/*.spec.*', 'lib/site/**') are project-root-relative. Matching the raw absolute path against those globs silently never matches once the checkout path itself contains a dot-segment (e.g. this worktree's .loom/worktrees/... path) because minimatch's ** does not cross dot-directories by default — found by instrumenting the rule during benchmark debugging, not by inspection.
- Marked @typescript-eslint/parser, @typescript-eslint/utils and minimatch --external in the tsup build, and moved @typescript-eslint/parser from devDependencies to dependencies.: Without --external, tsup bundled the TypeScript compiler transitively pulled in by @typescript-eslint/utils, producing a 10.58MB dist/index.js; marking them external (they're real npm dependencies, resolved from the consumer's node_modules) dropped it to ~9KB. @typescript-eslint/parser also had to move to dependencies because every shipped preset embeds it as languageOptions.parser at runtime — a devDependency would be missing from a consumer's install.
- Typed the plugin object and preset configs with a local SaturdayPlugin/SaturdayPresetConfig interface (src/configs/build-config.ts) instead of ESLint's own ESLint.Plugin/Linter.Config types.: tsup's --dts step failed: ESLint 9's own Rule/RuleDefinition generic and @typescript-eslint/utils's RuleModule type are structurally incompatible (different RuleContext shape) even though both are valid ESLint rule modules at runtime. This is a known cross-library friction point; a local loose type sidesteps it without any runtime effect.
- tsconfig.json uses module: ESNext / moduleResolution: Bundler instead of the saturday-playwright template's NodeNext/NodeNext.: NodeNext requires every relative import to carry an explicit .js extension for the DTS build step, which this package's many relative imports (src/rules/*, src/configs/*, src/settings/*) didn't have; Bundler resolution is the correct mode for a package that is always consumed through tsup's bundle rather than run directly via Node's ESM loader, and needs no extension rewriting.
- devDependencies.eslint pinned to '9.39.1' (matching this worktree's already-resolved lockfile version), not the spec's literal '9.39.5'; eslint-plugin-cypress pinned to ^6.4.4 (not latest 7.x) and eslint-plugin-wdio pinned to exact '9.23.0' (not latest 10.x).: magic-shop-playwright-lint (the package the spec says to match eslint versions with) has not been delivered in this worktree yet, so there is no real version to match; pinning 9.39.5 would have introduced a second resolved eslint version in pnpm-lock.yaml, violating the explicit NFR 'the lockfile holds one eslint version'. eslint-plugin-cypress@7.x and eslint-plugin-wdio@10.x both require eslint >=10 as a peer, which conflicts with 9.39.1; the pinned versions are the newest releases of each that are compatible, verified by a clean `pnpm install` with zero unmet-peer warnings.

## Deviations from Analysis

- architecture-notes.md's meta.ts decision: 'import packageJson from ../package.json with { type: "json" }': Used a plain `import packageJson from '../package.json';` with tsconfig's resolveJsonModule instead. The import-attribute syntax adds risk across tsup's dual cjs+esm output for no behavioral difference (esbuild inlines the JSON either way); the plain form is the long-standing, more broadly compatible convention.
- architecture-notes.md's rule-creator.test.ts fitness function: 'a Vitest test reads README.md and asserts an anchor exists for every rule-registry key': Not written this stage: the package README is the tech-writer's deliverable (per analysis.md's task split) and does not exist yet. meta.docs.url is still built correctly from the shared urlCreator; the README round-trip check should be added once README.md exists — noted for QA/tech-writer below.
- Spec's literal devDependencies.eslint = '9.39.5': See keyDecisions — pinned to 9.39.1 instead to avoid a second resolved eslint version in the lockfile, since the version the spec names (magic-shop-playwright-lint's) doesn't exist in this worktree yet to verify against.

## Dependencies Added

- `@typescript-eslint/utils` ^8.79.0 — ESLintUtils.RuleCreator + TSESTree types for writing and typing both rules.
- `@typescript-eslint/parser` ^8.79.0 — Assigned as languageOptions.parser in every shipped preset; must be a real dependency (not devDependency) since consumers need it resolvable at runtime.
- `minimatch` ^11.0.33 — Glob matching for settings.saturday.layers -> Layer resolution.
- `@typescript-eslint/typescript-estree` ^8.79.0 — devDependency: parses small code snippets in driver-call.test.ts to build real CallExpression AST nodes for unit-testing the shared predicate directly.
- `eslint` 9.39.1 — devDependency, pinned to the monorepo's already-resolved 9.x version; peerDependencies.eslint stays '^9.24.0 || ^10.0.0' per the spec.
- `eslint-plugin-playwright` ^2.12.3 — Benchmark harness devDependency: runs alongside the page-object preset over playwright-pom/agent-generated/unstructured suites.
- `eslint-plugin-cypress` ^6.4.4 — Benchmark harness devDependency for cypress-modules; pinned to the 6.x line because 7.x requires eslint>=10.
- `eslint-plugin-wdio` 9.23.0 — Benchmark harness devDependency for wdio-getters; exact-pinned because every 9.x release from 9.25.0 onward requires eslint ^9.39.2, which the monorepo's pinned 9.39.1 doesn't satisfy.
- `typescript` ^5.6.3 — Matches the monorepo's existing saturday-playwright devDependency range (resolves to the already-locked 5.9.3).
- `tsup` ^8.3.0 — Build tool, matching saturday-playwright's template.
- `rimraf` ^6.0.1 — clean script, matching saturday-playwright's template.
- `vitest` ^4.0.16 — Test runner, matching the monorepo's already-locked version.
- `@vitest/coverage-v8` ^4.0.16 — Coverage reporting for the 85% changed-line gate.
- `@types/node` ^20.11.0 — Node type definitions for scripts/* and fs/path usage, matching saturday-playwright's template.

## Notes for QA

- pnpm --filter @orieken/eslint-plugin-saturday run benchmark writes benchmarks/RESULTS.md. Current run: every slice-1a gated id (AG-1..AG-5, CY-4, CY-7, PW-4, PW-7, UN-1, UN-2, WD-4, WD-7) shows 'caught', and saturday-structured shows zero unexpected saturday/* reports — please re-verify by re-running the benchmark script rather than trusting this note.
- cypress-modules' RESULTS.md lists one additional, non-gated saturday/test-bypasses-model finding on cypress/e2e/login.cy.ts (cy.signIn(...) — a custom command call whose receiver is literally `cy`, matching the spec's driver-call definition literally). This is expected per the rule's definition, not a bug, and does not affect any gated suite.
- architecture-notes.md's Open Architectural Question about whether slice-1b's '>=3 valid/>=3 invalid RuleTester' bullet also gates slice 1a was left unresolved by the architect, pending Oscar's confirmation. Moot in practice here: test-bypasses-model.test.ts has 4 valid/6 invalid cases and assertion-in-model.test.ts has 5 valid/5 invalid cases, so the requirement is met either way.
- The meta.docs.url -> README-anchor round-trip fitness function from architecture-notes.md was not implemented as a test this stage (README doesn't exist yet). Once tech-writer produces README.md, consider adding src/rules/shared/rule-creator.test.ts asserting every rule-registry key has a matching '#<rule-id>' anchor.
- Coverage: 98.14% stmt / 94.52% branch / 100% func / 100% lines overall (vitest run --coverage via the run-tests skill). All new/changed lines are covered well above the 85% floor.
- pnpm-lock.yaml diff is purely additive (261 insertions, 0 deletions) and scoped to the new packages/eslint-plugin-saturday importer plus its own new package resolutions — verified by reading the full diff this session.

## Notes for DevOps

- Add `pnpm --filter @orieken/eslint-plugin-saturday run build` and `pnpm --filter @orieken/eslint-plugin-saturday run test` to the existing Build Packages / Test Packages steps in .github/workflows/packages.yml, per analysis.md's DevOps Tasks. Not done by this stage — out of the developer's scope.
- Do not add @orieken/eslint-plugin-saturday to the publish job's filter list (publishing to npm is explicitly out of scope for this slice).
- No CI secrets, env vars, or infra changes needed — the package and its benchmark harness are filesystem-only (no network calls, no browser).
