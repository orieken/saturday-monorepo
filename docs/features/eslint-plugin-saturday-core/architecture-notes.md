---
feature: "eslint-plugin-saturday-core"
bounded_context: "Test Automation (Saturday Framework conventions) — the editor-lint sub-domain documented in DOMAIN_DICTIONARY.md section 9, distinct from Saturday Atlas's section 8 Layer/Preset terms of the same name."
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call", "Suppression"]
files_touched: ["packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts", "packages/eslint-plugin-saturday/src/settings/layers.ts", "packages/eslint-plugin-saturday/src/rules/<rule-id>.ts", "packages/eslint-plugin-saturday/src/configs/rule-registry.ts", "packages/eslint-plugin-saturday/src/configs/<preset>.ts", "packages/eslint-plugin-saturday/src/index.ts", "packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Architecture Notes: eslint-plugin-saturday-core

## Structural Decisions

### One file per rule under src/rules/<rule-id>.ts, each built with @typescript-eslint/utils's ESLintUtils.RuleCreator; src/rules/index.ts aggregates them into a Record<string, RuleModule> keyed by the bare rule id (no 'saturday/' prefix — that prefix is supplied only by the consumer's `plugins: { saturday: plugin }` mapping).
- **Rationale**: Matches the one-file-per-rule convention every real ESLint plugin in this ecosystem uses (eslint-plugin-react, typescript-eslint, eslint-plugin-cypress) and keeps each rule module under Sandi Metz's class/file limits. ESLintUtils.RuleCreator takes a single urlCreator(ruleName) callback, so meta.docs.url is generated once per rule call instead of hand-typed per rule, which is how the AC 'every rule defines meta.docs.url' gets satisfied without duplication.
- **Trade-offs**:
  - Pulls in @typescript-eslint/utils as a direct dependency (unavoidable anyway for rule-creation typing)
  - RuleCreator's generic messageIds/options typing is one extra line of boilerplate per rule file versus a bare object literal
- **Fitness Function**: Every file under src/rules/*.ts (excluding *.test.ts and index.ts) exports exactly one rule built via ESLintUtils.RuleCreator and is registered in src/rules/index.ts under its own bare id — verified by code-reviewer checks new rule files against this shape; no CI lint rule enforces plugin-authoring structure itself — not worth a custom rule for two rule files this slice
### meta.docs.url is built from a single urlCreator in src/rules/shared/rule-creator.ts: `ruleName => '${README_BASE_URL}#${ruleName}'`, where README_BASE_URL is the GitHub blob URL for packages/eslint-plugin-saturday/README.md on the repo's default branch. Every rule file imports this one RuleCreator instance, never eslint-utils's bare ESLintUtils.RuleCreator directly.
- **Rationale**: Centralizes the URL template in one place so the README's anchor-naming convention (one H2/H3 per rule, named after the rule id) only has to be kept in sync with one constant, not duplicated per rule file.
- **Fitness Function**: Every shipped rule's meta.docs.url resolves to a '#<rule-id>' anchor that exists in README.md — verified by A Vitest test (src/rules/shared/rule-creator.test.ts) reads README.md and asserts an anchor exists for every key in the rule registry
### Driver-call detection is one shared, pure function: `isDriverCall(node: TSESTree.CallExpression): boolean` in src/rules/shared/driver-call.ts, consumed by test-bypasses-model now and positioned for reuse by slice 1b's raw-locator-in-page (which also keys off the same driver-call vocabulary).
- **Rationale**: The spec defines 'driver call' once, above both the slice-1a and slice-1b rule lists, precisely so every rule that cares about page/cy/browser/$-calls shares one definition instead of re-deriving the receiver check. assertion-in-model does not call this function (it matches expect/.should/assert.* call names and import specifiers, a different shape), but the utility module is still the correct home for the concept so slice 1b does not duplicate it.
- **Fitness Function**: isDriverCall is defined in exactly one module and every rule that needs driver-call detection imports it rather than re-implementing the receiver check — verified by RuleTester cases in test-bypasses-model.test.ts covering every receiver form (page, this.page, cy, browser, bare $, bare $$, this.locator as a negative case) exercise the shared function directly
### Use ESLint's own built-in RuleTester (`import { RuleTester } from 'eslint'`) wired to Vitest, not @typescript-eslint/rule-tester. A single src/test-utils/rule-tester.ts exports `createRuleTester()`, which constructs the RuleTester with the shared typescript-eslint parser/languageOptions and binds RuleTester.describe/it/itOnly to Vitest's imported describe/it once, the first time it's called. Every rule test file calls createRuleTester() instead of importing RuleTester directly.
- **Rationale**: None of this slice's rules need type information (explicit AC and NFR), so @typescript-eslint/rule-tester's main advantage — richer diagnostics for typed rules — has no payoff here, and adding a second RuleTester implementation for no benefit violates design-principles.md's 'fewest elements'. ESLint's RuleTester has supported pluggable test frameworks via static describe/it/itOnly since 8.29, which is exactly the Vitest integration point needed.
- **Trade-offs**:
  - All rule test files must go through the shared factory, never import RuleTester directly, or the framework binding silently no-ops for that file
  - If a future slice needs typed-linting rules, this choice should be revisited — explicitly out of scope for slice 1a per the NFR
- **Fitness Function**: No rule test file imports RuleTester from 'eslint' or from '@typescript-eslint/rule-tester' directly — every test imports createRuleTester from src/test-utils/rule-tester.ts — verified by code-reviewer checklist item; cheap enough not to need a CI grep for two test files this slice
### Preset rule activation is table-driven via src/configs/rule-registry.ts, which exports two literal severity tables — ALL_PRESETS_RULE_SEVERITIES (this slice: { 'test-bypasses-model': 'error', 'assertion-in-model': 'error' }) and RECOMMENDED_ONLY_RULE_SEVERITIES (this slice: {}, empty) — plus a toSaturdayRuleEntries() helper that prefixes keys with 'saturday/'. Each of the four preset modules spreads toSaturdayRuleEntries(ALL_PRESETS_RULE_SEVERITIES) into its rules block; only recommended.ts additionally spreads toSaturdayRuleEntries(RECOMMENDED_ONLY_RULE_SEVERITIES).
- **Rationale**: Directly satisfies 'every preset turns on every saturday/* rule this package ships at its listed severity' and 'site-file-names... no preset references it yet... structured so adding it later needs no rework': slice 2 adds one entry, `'site-file-names': 'warning'`, to RECOMMENDED_ONLY_RULE_SEVERITIES and touches zero preset files. A rule meant for every preset is a one-line addition to the other table. No preset file is ever edited to add a rule.
- **Trade-offs**:
  - A rule that turns out to need a preset-specific severity (not just recommended-only vs. all) would need a third table or an override map — not needed by any rule in slices 1–2 per the spec, so deferred rather than built speculatively
  - rule-registry.ts becomes the one file that must be updated in the same commit as any new rule file, or the rule ships with zero preset coverage silently
- **Fitness Function**: Every key in src/rules/index.ts's rule registry appears in exactly one of ALL_PRESETS_RULE_SEVERITIES or RECOMMENDED_ONLY_RULE_SEVERITIES — no rule shipped with zero preset coverage, none listed in both — verified by Vitest unit test (src/configs/rule-registry.test.ts) asserts Object.keys(rules) equals the disjoint union of both severity tables' keys
### The plugin object is built once in src/index.ts as `const plugin: ESLint.Plugin = { meta, rules, configs: {} }`, then `plugin.configs = { recommended: buildConfig(...), 'page-object': buildConfig(...), cypress: buildConfig(...), webdriverio: buildConfig(...) }` is assigned after the fact. `buildConfig()` (src/configs/build-config.ts) returns a flat-config object whose `plugins` field is `{ saturday: plugin }` — the same plugin object reference every time, not a fresh literal per preset.
- **Rationale**: ESLint's flat-config loader throws 'Cannot redefine plugin' when two configs in the same array register different object identities under the same plugin key. A consumer who composes two of this plugin's presets in one eslint.config.* (unlikely for the four mutually-exclusive framework presets here, but a real pattern elsewhere in the ecosystem, e.g. combining with a site-specific override) must not hit that. This is the same self-referential-object pattern typescript-eslint's and eslint-plugin-react's own flat-config presets use for the same reason.
- **Fitness Function**: Building an ESLint instance with two of this plugin's exported configs spread into one flat-config array does not throw ESLint's duplicate-plugin-definition error — verified by Vitest integration test in src/index.test.ts: new ESLint({ overrideConfigFile: true, baseConfig: [...saturday.configs.recommended, ...saturday.configs.cypress] }).lintText('') resolves without throwing
### Layer resolution is one pure function, resolveLayer(filename, layers) in src/settings/layers.ts, with fixed precedence: ignore > test > model > other (ignore is checked before test/model even on a match; between test and model, test wins, per the spec's stated edge case; no match of any list is other).
- **Rationale**: The spec states test wins over model on overlap but is silent on ignore's priority relative to test/model. Ignore exists specifically so a consumer can exempt a path that would otherwise match a test or model glob (e.g. a fixture under tests/), so it has to outrank both or it cannot do its job. This is a cheap, reversible, single-function decision — no RFC needed.
- **Fitness Function**: resolveLayer's precedence (ignore > test > model > other) is exercised for all four outcomes, including both overlap edge cases (test+model match, ignore+test match) — verified by Vitest unit tests in src/settings/layers.test.ts
### src/meta.ts reads name/version from package.json via a static JSON import (`import packageJson from '../package.json' with { type: 'json' }`), not a runtime fs.readFileSync, so tsup/esbuild inlines the values at build time and the published dist/ has no runtime dependency on package.json's location.
- **Rationale**: Matches the AC 'meta (name and version from package.json)' literally while keeping the built artifact self-contained — a runtime readFileSync relative to import.meta.url breaks once the package is consumed from node_modules with a different directory depth, which a static JSON import sidesteps entirely.
- **Fitness Function**: plugin.meta.name === '@orieken/eslint-plugin-saturday' and plugin.meta.version === the package.json version after a built dist/index.js is required from outside the package source tree — verified by Vitest test that imports from '../dist/index.js' (post-build) and asserts meta fields — same pattern saturday-playwright could use but doesn't yet; worth adding here since meta correctness is an explicit AC
### The benchmark harness (scripts/run-benchmarks.mjs) reads Atlas's existing packages/saturday-atlas/benchmarks/<suite>/expected.json files directly as the id→rule→file→marker source of truth. It does not introduce a second expectations format. For each suite, it filters that suite's `expected` array to entries whose `rule` is a key in this package's own rule registry (src/configs/rule-registry.ts) and whose `proposed` flag is not `true`; everything else is out of this harness's scope and is neither asserted caught nor reported missed.
- **Rationale**: Verified by reading the files directly: agent-generated/expected.json, unstructured/expected.json, playwright-pom/expected.json, cypress-modules/expected.json and wdio-getters/expected.json already carry `"rule": "test-bypasses-model"` and `"rule": "assertion-in-model"` entries with `file` (and occasionally `marker`) fields for exactly the ids this slice must catch (AG-1..AG-4, AG-5, CY-4, CY-7, PW-4, PW-7, WD-4, WD-7, UN-1, UN-2). Duplicating that mapping inside eslint-plugin-saturday would violate 'no duplication' and risk drifting from Atlas's ids, which the spec's own Decision requires staying in sync (one name, one smell, both tools). `proposed: true` entries (AG-6/7/8, UN-4/5/6, etc.) name smells no shipped rule — Atlas's or ours — implements yet and must stay excluded from the gate.
- **Trade-offs**:
  - Couples this package's benchmark harness to Atlas's benchmarks/ directory and its expected.json schema, even though neither package imports the other's code — an Atlas schema change is a breaking change for this harness too
  - A rule-id typo or rename drift between the two packages silently drops that id from the gated set rather than failing loudly, which is why the fitness function below pins the exact known id set rather than trusting the filter alone
- **Fitness Function**: The gated id set this harness computes from the real expected.json files for slice 1a is exactly {AG-1, AG-2, AG-3, AG-4, AG-5, CY-4, CY-7, PW-4, PW-7, WD-4, WD-7, UN-1, UN-2} — a drop in that count from a future Atlas rename would be caught immediately — verified by Vitest test in scripts/run-benchmarks.test.ts asserting the exact id set, independent of whether each id is actually caught by the rule (that's the separate RESULTS.md acceptance check)
### The public-plugin dependency for each suite's matching framework (eslint-plugin-playwright, eslint-plugin-cypress, the WebdriverIO plugin) runs inside the same ESLint instance as the saturday/* preset for that suite, via baseConfig: [...saturday.configs.<preset>, publicPluginConfig]. Its findings are rendered as additional informational rows in RESULTS.md and are never part of the caught/missed gate.
- **Rationale**: Matches the spec's explicit 'public-plugin rows are listed in the results and are not gated' — keeps the acceptance gate scoped to this package's own rules while still giving a human reviewer the full picture per suite.
- **Fitness Function**: RESULTS.md lists a row per public-plugin finding per suite with no pass/fail semantics attached — verified by Manual review of generated benchmarks/RESULTS.md during QA/code-review — rendering format, not a behavior to unit test

## Component Placement

- `isDriverCall and other pure AST predicates` → domain layer, `packages/eslint-plugin-saturday/src/rules/shared/driver-call.ts` — Pure function over an AST node, zero ESLint-runtime dependency beyond TSESTree types; the stable core both slice 1a and slice 1b rules share.
- `resolveLayer` → domain layer, `packages/eslint-plugin-saturday/src/settings/layers.ts` — Pure function mapping a filename + glob settings to a layer; no ESLint types needed at all, reusable by every layer-aware rule.
- `test-bypasses-model, assertion-in-model` → rule layer, `packages/eslint-plugin-saturday/src/rules/<rule-id>.ts` — One file per rule, the universal ESLint-plugin-authoring convention; built via the shared RuleCreator from src/rules/shared/rule-creator.ts.
- `rule-registry (severity tables + toSaturdayRuleEntries)` → adapter layer, `packages/eslint-plugin-saturday/src/configs/rule-registry.ts` — Bridges the rule registry (domain-ish data) to ESLint's config shape; the single point slice 2 touches to add site-file-names.
- `recommended, page-object, cypress, webdriverio presets` → adapter layer, `packages/eslint-plugin-saturday/src/configs/<preset>.ts` — Each wires its default layer globs plus rule-registry output into a flat-config object; no rule logic lives here.
- `plugin entry (meta, rules, configs)` → adapter layer, `packages/eslint-plugin-saturday/src/index.ts` — The package's public surface — the only file that assembles rules + configs into the ESLint.Plugin shape consumers import.
- `run-benchmarks.mjs` → tooling layer, `packages/eslint-plugin-saturday/scripts/run-benchmarks.mjs` — A dev-time CLI script against the built dist/, modeled directly on packages/saturday-atlas/scripts/run-benchmarks.mjs; not part of the published plugin surface.

## Bounded Context

- **Owning Context**: Test Automation (Saturday Framework conventions) — the editor-lint sub-domain documented in DOMAIN_DICTIONARY.md section 9, distinct from Saturday Atlas's section 8 Layer/Preset terms of the same name.
- **Context Crossings**: Rule-id namespace shared by convention with @orieken/saturday-atlas (test-bypasses-model, assertion-in-model keep Atlas's ids, per the spec's Decision) — naming coupling only, no import dependency either direction., This package's benchmark harness reads (never writes or imports code from) packages/saturday-atlas/benchmarks/<suite>/expected.json as its id→rule→file mapping source of truth — a data-only crossing, confirmed by inspecting those files directly this session., apps/ye-olde-magic-shop's lint pipeline is not touched until slice 3 — no crossing in this slice.

## Stability Design

- **None — deliberately no retry/circuit-breaker/backoff pattern** on entire package — Every operation (ESLint rule execution, layer resolution, the benchmark harness) is synchronous, local, filesystem-only; architecture-guardrails.md #5 governs network calls, and this package makes none. Stated explicitly so the absence reads as a decision, not an oversight.

## Observability Design

- Per-suite one-line summary (suite name, caught/planted count, false-positive count, detected preset) printed via console.log emitted from scripts/run-benchmarks.mjs (a dev-time CLI script, not a running service — architecture-guardrails.md #8's adapter/interceptor boundary doesn't apply to a one-shot script) (cardinality: One line per benchmark suite — six suites this slice, fixed and low-cardinality.)

## Layer Boundary Checks

- [NOT_APPLICABLE] domain modules (src/rules/shared/*.ts, src/settings/layers.ts) must not import from adapter modules (src/configs/*.ts, src/index.ts) — mcp__loom__dependencies_of / dependents_of / describe were not available as tools in this session, so the graph could not be queried; said explicitly per the architect's own process note. Moot regardless: packages/eslint-plugin-saturday does not exist yet (git status confirms only DOMAIN_DICTIONARY.md is modified in this worktree), so there are no existing imports to check. The rule above is prospective guidance for the developer, not a verified-clean result.

## Anti-Pattern Check

- Shotgun surgery (adding a rule touching every preset file): not found — Explicitly designed against via the rule-registry decision — adding a rule to ALL_PRESETS_RULE_SEVERITIES or RECOMMENDED_ONLY_RULE_SEVERITIES is the only edit; no preset file changes.
- Premature generalization (building a custom rule-creation framework): not found — Using @typescript-eslint/utils's ESLintUtils.RuleCreator directly rather than wrapping it in a bespoke abstraction — two rules this slice do not justify a framework-on-a-framework.
- Leaky abstraction (layer resolution): not found — resolveLayer is the single function every layer-aware rule calls; callers never need to know the glob-matching library or precedence order, only the four-value result.
- God object (rule-registry / configs modules): not found — Registry modules hold only data (severity tables) and one prefixing helper — no rule logic migrates into them.

## Fitness Functions

- **Every shipped rule's meta.docs.url resolves to a '#<rule-id>' anchor that exists in README.md**
  - **Verification**: Vitest test reading README.md and asserting an anchor per rule-registry key
  - **Owner**: qa-engineer
- **Every key in the rule registry (src/rules/index.ts) appears in exactly one of ALL_PRESETS_RULE_SEVERITIES or RECOMMENDED_ONLY_RULE_SEVERITIES**
  - **Verification**: Vitest unit test in src/configs/rule-registry.test.ts
  - **Owner**: qa-engineer
- **Composing two of this plugin's exported configs in one flat-config array does not throw ESLint's duplicate-plugin-definition error**
  - **Verification**: Vitest integration test in src/index.test.ts building an ESLint instance from two configs and linting trivial text
  - **Owner**: qa-engineer
- **resolveLayer's precedence (ignore > test > model > other) holds for all four outcomes including both overlap edge cases**
  - **Verification**: Vitest unit tests in src/settings/layers.test.ts
  - **Owner**: qa-engineer
- **plugin.meta.name and plugin.meta.version match package.json when the built dist/index.js is imported from outside the source tree**
  - **Verification**: Vitest test importing from dist/index.js after build, asserting meta fields
  - **Owner**: qa-engineer
- **The benchmark harness's gated id set for slice 1a is exactly {AG-1..AG-5, CY-4, CY-7, PW-4, PW-7, WD-4, WD-7, UN-1, UN-2}, independent of whether each is actually caught**
  - **Verification**: Vitest test in scripts/run-benchmarks.test.ts asserting the exact id set derived from the real expected.json files
  - **Owner**: qa-engineer
- **Cyclomatic complexity < 7 per function across the new package**
  - **Verification**: analyze-complexity skill / existing complexity CI gate run over packages/eslint-plugin-saturday
  - **Owner**: devops-engineer
- **At least 85% coverage on changed lines**
  - **Verification**: vitest run --coverage in CI for the new package
  - **Owner**: qa-engineer
- **No rule file requests typed-linting services (parserServices/type-checker) and no rule test file imports RuleTester directly instead of the shared createRuleTester() factory**
  - **Verification**: Code review checklist — not worth a CI grep for two rule files this slice
  - **Owner**: code-reviewer
- **pnpm-lock.yaml diff stays scoped to the new importer for packages/eslint-plugin-saturday, and introduces no second resolved eslint version**
  - **Verification**: Manual diff inspection during code review; cross-check against whatever eslint version apps/ye-olde-magic-shop's lockfile entry (from magic-shop-playwright-lint) actually resolved to, not the spec's stated 9.39.5 if the lockfile disagrees
  - **Owner**: code-reviewer

## Refactoring Opportunities

None

## Developer Handoff Notes

- Scaffold packages/eslint-plugin-saturday following packages/saturday-playwright's package.json/tsconfig.json shape exactly (type: module, tsup --dts --format cjs,esm, vitest run --coverage, rimraf clean, prepack hook).
- Add dependencies precisely: @typescript-eslint/parser (assigned to languageOptions.parser in every preset) and @typescript-eslint/utils (ESLintUtils.RuleCreator + TSESTree types for rule bodies) — not the combined 'typescript-eslint' meta-package, which is aimed at consumers composing tsconfig-based configs, a need this plugin doesn't have since no rule is type-aware.
- Before pinning devDependencies.eslint to 9.39.5: the current lockfile in this worktree resolves eslint@9.39.1, not 9.39.5 as the spec states for magic-shop-playwright-lint. Check what that package actually locked before running pnpm install here, and pin to match it exactly — the NFR is 'one eslint version in the lockfile,' and introducing a second resolved version to chase the spec's stated number literally would violate that NFR instead of satisfying it.
- src/index.ts must build `plugin` once, then assign plugin.configs after the fact, and every preset's buildConfig() must reference that same `plugin` object under `plugins: { saturday: plugin }` — not a new object literal per preset. Get this wrong and composing two presets throws ESLint's duplicate-plugin error at runtime, a failure mode the acceptance criteria don't directly test for other than via the fitness test listed above.
- Resolve the exact npm package name for the WebdriverIO community ESLint plugin (eslint-plugin-wdio is the likely candidate but unverified this session — no web-search tool was available) against the npm registry before adding it as a devDependency; do not guess and pin a name that may not exist or may be a different package than intended.
- benchmarks/RESULTS.md's rendering can mirror packages/saturday-atlas/scripts/run-benchmarks.mjs's renderResults/renderSuite shape (table of suite/preset/caught-of-planted/unexpected, then one section per suite) — it's already the right shape for this package's own harness, just add a column or block for public-plugin findings (informational, not gated) alongside the saturday/* gated rows.
- Do not write a second expectations file for the benchmark harness — read packages/saturday-atlas/benchmarks/<suite>/expected.json directly and filter by rule-registry membership + non-proposed, as specified in the structural decision above.

## Open Architectural Questions

- Exact WebdriverIO ESLint plugin package name for the benchmark harness devDependency — needs registry verification before pnpm install; do not guess.
- Whether the >=3 valid / >=3 invalid RuleTester coverage bullet (textually under the spec's 'Slice 1b' heading) should be treated as a hard AC for the two slice-1a rules too, or just good practice — analyst flagged this for Oscar; architecture here assumes the lighter reading (good practice, not a gating AC for 1a) and doesn't block on it, but QA should confirm before treating a 2-valid/2-invalid test file as insufficient or sufficient.
- Confirm the actual locked eslint version for magic-shop-playwright-lint in apps/ye-olde-magic-shop before the developer pins devDependencies.eslint here, since this worktree's lockfile currently shows 9.39.1 rather than the spec's stated 9.39.5.
