---
feature: "eslint-plugin-saturday-core"
bounded_context: ""
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call", "Suppression"]
files_touched: ["packages/eslint-plugin-saturday/src/index.test.ts", "packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts", "packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts"]
issue_refs: ["eslint-plugin-saturday-core (factory intake, .claude/factory/claims/eslint-plugin-saturday-core.md)"]
linked_adrs: []
linked_kis: []
---

# Code Review: eslint-plugin-saturday-core

## Overall Status

**APPROVED**

## Design Narrative

packages/eslint-plugin-saturday is a new ESLint flat-config plugin built from small, single-purpose pure functions (resolveLayer, isDriverCall, driverCallName, assertionCallName) composed into two rule modules that share one RuleCreator and one layer-resolution utility. Preset activation is table-driven through rule-registry.ts so the four framework presets never need per-rule edits, and a single plugin object is mutated in place and reused across every preset's flat-config to avoid ESLint's duplicate-plugin-definition error. The benchmark harness reads Saturday Atlas's own expected.json files as its single source of truth instead of duplicating that mapping, keeping both tools' rule-id vocabulary in sync by construction. Behaviour change: yes (net-new package and rules; no existing code modified).

## Design Score

- **Clarity** 5/5
- **Cohesion** 5/5
- **Coupling** 4/5
- **Craft** 4/5

## Security Surface

None

## Performance Surface

None

## Test Design Review

- test-bypasses-model.test.ts, 6 invalid cases: YES — asserts exact messageId and driverCallName data per case; would fail if the rule stopped reporting or mis-identified the call name.
- test-bypasses-model.test.ts, 4 valid cases: YES — would fail if the rule incorrectly reported on model/other-layer files or on an allow-exempted call.
- assertion-in-model.test.ts, 5 invalid cases: YES — asserts exact messageId and call/imported data; would fail if the rule stopped detecting expect()/.should()/assert.*/the expect import.
- assertion-in-model.test.ts, 5 valid cases: YES — would fail if the rule incorrectly reported on test-layer files, non-expect imports, computed member calls, or non-member/non-identifier callees.
- driver-call.test.ts, isDriverCall (11 table-driven cases): YES — positive/negative assertions against real AST nodes; would fail if receiver-matching regressed for any driver form.
- driver-call.test.ts, driverCallName (4 cases): YES — asserts exact literal name strings; would fail if naming logic regressed.
- layers.test.ts, resolveLayer (6 cases) and readLayerGlobs (2 cases): YES — asserts the literal Layer value including both overlap edge cases; would fail if precedence order changed.
- rule-registry.test.ts (2 cases): YES — asserts the registry's exact key partition and the saturday/ prefix; would fail if a rule were added to zero or both severity tables.
- index.test.ts, meta test: NO — reads plugin.meta from the source module ('./index'), not the built '../dist/index.js' that architecture-notes.md's fitness function specifies; it can catch meta.ts returning the wrong value but not the tsup/static-JSON-inlining risk the architecture decision was written to guard against. See finding below — non-blocking, I verified the built dist/index.js bakes in the correct values independently.
- index.test.ts, rules/configs export test: YES — would fail if a rule or preset were dropped from the plugin's exports.
- index.test.ts, duplicate-plugin-definition test: YES — builds a real ESLint instance from two composed presets and lints; would fail if the shared-plugin-object pattern regressed.
- run-benchmarks.test.ts, gated id set: YES — asserts the exact literal id set against the real expected.json files; would fail if Atlas renamed, added, or removed a mapped id.

## Verification of Developer Self-Review

- Complexity < 7 claim verified independently: ran ESLint's own complexity rule (capped at 6) over every src/*.ts and scripts/*.mjs file — zero violations, consistent with the self-review's hand-checked claim that driverCallName is the highest at complexity 6.
- Test/build/benchmark claims verified independently: pnpm run build, pnpm run test (49/49 passing, 98.14%/94.52%/100%/100% coverage), and pnpm run benchmark (exits 0, all gated ids caught, output identical to the committed benchmarks/RESULTS.md) all reproduced exactly as implementation-notes.md states.
- Dependency-direction claim verified independently: read every import in src/rules/shared/*.ts and src/settings/layers.ts — none import from src/configs/* or src/index.ts, matching the self-review.
- pnpm-lock.yaml diff claim verified independently: 261 insertions, 0 deletions, scoped to the new importer, no second resolved eslint version introduced; pnpm install --frozen-lockfile produced no peer-dependency warnings for eslint/eslint-plugin-cypress/eslint-plugin-wdio.

## Feedback for the Developer

### 1. Strengthen fitness-function test (non-blocking)
- **File**: `packages/eslint-plugin-saturday/src/index.test.ts`
- **Smell**: architecture-notes.md's meta fitness function calls for a Vitest test importing the built '../dist/index.js' to verify plugin.meta survives tsup's bundling and the static package.json import outside the source tree. index.test.ts instead imports from './index' (source), which cannot catch a regression in that specific risk (e.g. a future switch back to fs.readFileSync, or a tsup externals change). This substitution from the architecture spec isn't recorded in implementation-notes.md's Deviations from Analysis section, unlike two other, smaller departures that are recorded there.
- **Instruction**: Add a test that imports the built dist/index.js and asserts plugin.meta.name/version as architecture-notes.md specifies, or record in Deviations why testing the source module is an adequate substitute. Non-blocking: I built the package and confirmed dist/index.js currently bakes in the correct meta values, but the regression guard the architecture decision asked for doesn't exist in the suite today.
### 2. Document precondition (architecture-guardrails.md #7) (non-blocking)
- **File**: `packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts`
- **Smell**: driverCallName's receiver fallback (`callee.object.type === 'Identifier' ? callee.object.name : 'this.page'`) silently assumes its input already passed isDriverCall/isThisPage's check, so any member-expression object that is neither a plain Identifier nor this.page gets mislabeled 'this.page' rather than failing loudly. The function doesn't state that precondition.
- **Instruction**: Add a `PRECONDITION: node is already a driver call per isDriverCall` comment per architecture-guardrails.md #7, or check isThisPage(callee.object) explicitly in the fallback instead of defaulting to a string literal. Non-blocking: the only caller today (test-bypasses-model.ts) always checks isDriverCall first, so this is latent, not live.
### 3. Informational — no action required (non-blocking)
- **File**: `packages/eslint-plugin-saturday/src/rules/test-bypasses-model.ts`
- **Smell**: `context.settings as SaturdaySettings` is an unchecked type assertion rather than a runtime-narrowed unknown (architecture-guardrails.md #4's preferred pattern for genuinely unknown input). A malformed eslint.config (e.g. layers.test as a string instead of string[]) passes the cast silently and fails later inside minimatch with a less clear error.
- **Instruction**: Acceptable as judgment-only for this slice: settings is trusted local dev-time config, not user-facing input crossing a trust boundary. No change requested; worth runtime-validating settings.saturday.layers only if a bad-config failure mode becomes a real support burden.
