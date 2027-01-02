---
feature: "eslint-plugin-saturday-core"
bounded_context: ""
domain_terms: ["Layer (lint)", "Layer globs", "Preset (lint)", "Driver call"]
files_touched: []
issue_refs: ["eslint-plugin-saturday-core (factory intake, .claude/factory/claims/eslint-plugin-saturday-core.md)"]
linked_adrs: []
linked_kis: []
---

# Security Review: eslint-plugin-saturday-core

## Threat Model Summary

eslint-plugin-saturday is a pure static-analysis ESLint flat-config plugin: it walks the AST of files the developer already controls (their own repo, via ESLint) and reports lint messages. There is no authentication, no session or token handling, no network call, no database access, no file write in the shipped runtime path, and no data that crosses a trust boundary between an untrusted external party and this code. The two rules (test-bypasses-model, assertion-in-model) only read context.filename, context.cwd, context.settings.saturday.layers (local project config, same trust level as eslint.config.js itself) and the AST of the file being linted, then call context.report() — a pure function from AST in to diagnostic message out. The benchmark script (scripts/run-benchmarks.mjs) is a devDependency-only local tool that reads fixture files under packages/saturday-atlas/benchmarks/ and writes benchmarks/RESULTS.md; it never ships in dist/ and isn't reachable by a consumer of the published package. Read every rule, settings resolver, config builder, and the benchmark harness directly (not just implementation-notes.md's summary) and found no auth surface, no secret/token handling, no dynamic code execution (no eval/Function/child_process), no SQL, and no unbounded network or file I/O outside the expected local build/benchmark scripts. code-review-report.md's own 'Security Surface: None' call is correct.

## Dependency Audit

- Ran `pnpm audit --json` (monorepo-wide, then filtered to paths containing 'eslint-plugin-saturday').
- The package's own shipped runtime dependencies — @typescript-eslint/utils@^8.79.0, @typescript-eslint/parser@^8.79.0, minimatch@^11.0.33 (resolved 11.0.33) — have zero open advisories. Specifically checked every minimatch ReDoS advisory in the audit (1113459/1113465/1113466/1113538/1113544/1113545/1113546/1113552/1113553/1244623/1251034): every one's 'findings' list cites a different, older minimatch resolution used by other packages in the monorepo (3.1.2 via eslint's own old minimatch, 9.0.5 via apps/ye-olde-magic-shop, 10.1.1 via apps/saturday-node-cli) — none cite this package's 11.0.33, and 11.0.33 is above every advisory's patched-version floor (>=11.0.1, >=11.0.8).
- devDependency-only transitive advisories do exist under the packages__eslint-plugin-saturday path: flatted (via eslint>file-entry-cache>flat-cache, 2 HIGH — unbounded recursion DoS and prototype pollution in parse()), js-yaml (via eslint>@eslint/eslintrc, 4 HIGH + 1 moderate — quadratic-CPU DoS variants), vite (via vitest, 1 CRITICAL RCE + multiple HIGH/moderate — all describe a network-exposed dev server attack surface that doesn't exist here since vite is only used internally by vitest's test runner, never started as a standalone dev server), and semver (via @typescript-eslint/typescript-estree, 1 moderate ReDoS in range parsing, used only inside one unit test's AST-building helper).
- None of these four are newly introduced by this slice: implementation-notes.md's pnpm-lock.yaml diff claim (261 insertions, 0 deletions, no second resolved eslint or vitest version) was verified independently by code-reviewer and holds — eslint 9.39.1 and vitest ^4.0.16 are both pinned to versions already resolved elsewhere in this monorepo, so these transitive advisories are pre-existing monorepo-wide dev-tooling debt this feature inherits rather than adds, and none of the four packages are part of the published dist/ (tsup externals only @typescript-eslint/utils, @typescript-eslint/parser and minimatch; everything else is devDependency-only, build/test-time).
- Not blocking QA: no Critical or High CVE was found in a dependency this slice newly introduced at a newly-introduced vulnerable version. Recommend tracking the monorepo-wide eslint/vitest transitive chain (flatted, js-yaml, vite) via dependency-auditor or the next scheduled dependency-update pass — out of scope for this package's own remediation.

## STRIDE Analysis

None

### Spoofing

No identity, session, or credential concept exists anywhere in this plugin — it has no notion of a 'user' to impersonate. Not applicable.

### Tampering

Only externally-influenced input is context.settings.saturday.layers (glob arrays from the consumer's own eslint.config.js) and the AST of the file being linted — both are the same trust level as the source tree ESLint is already run against. minimatch@11.0.33 is patched against every known ReDoS class, so a pathological glob in layers config can't cause catastrophic backtracking. No data is written back into linted source (rules only report(), never autofix in this slice).

### Repudiation

A linter producing diagnostic text has no user-attributable action to repudiate; lint output isn't an audit trail and isn't claimed to be one. Not applicable.

### Information Disclosure

Egress check: grepped the whole package for eval/Function/child_process/execSync/spawn/fetch/http and found none. The only network-capable dependency anywhere in the chain (vite, via vitest) is devDependency-only and never started as a server in this package's scripts. The plugin has no outbound call of any kind.

### Denial of Service

Each rule's create() runs a handful of cheap AST-node type checks per CallExpression/ImportDeclaration — linear in file size, no recursion, no unbounded loop over external input. readLayerGlobs/resolveLayer call minimatch once per configured glob per file; glob count is bounded by the project's own eslint.config.js, and minimatch@11.0.33 is patched against the catastrophic-backtracking classes listed in the dependency audit above.

### Elevation of Privilege

No role, permission, or privilege boundary exists in an ESLint rule's execution model — it runs with exactly the local process's own filesystem-read permission ESLint itself already has, and writes nothing except the benchmark harness's own local RESULTS.md file. Not applicable.

## Findings

None

## Files Modified

None

## Security Checklist

- [x] No hardcoded secrets, API keys, or tokens in source or config
- [x] No auth/session/token handling in scope (feature has none) — N/A — no auth surface
- [x] No user-supplied input crosses a trust boundary into this code (config and linted source are both local, same-trust-level as the project itself)
- [x] No dynamic code execution (eval, new Function, child_process, exec/spawn)
- [x] No unbounded network call (none exist in the shipped runtime path)
- [x] No SQL or other injection surface (feature has no data store)
- [x] Shipped runtime dependencies (@typescript-eslint/utils, @typescript-eslint/parser, minimatch) have zero open advisories at their resolved versions
- [x] No newly-introduced dependency resolution duplicates or downgrades an already-patched version elsewhere in the lockfile — Verified via code-reviewer's pnpm-lock.yaml diff claim plus this review's own audit filter
- [ ] Pre-existing devDependency-only transitive advisories (flatted/js-yaml via eslint, vite via vitest, semver via typescript-estree) tracked for a separate dependency-update pass — Monorepo-wide pre-existing debt, not introduced by this slice, not blocking — see dependencyAudit

## Notes for QA

- No security-driven test requirements for this slice: no auth, no API, no user-facing runtime input validation to probe. The existing RuleTester suites (test-bypasses-model.test.ts, assertion-in-model.test.ts, driver-call.test.ts, layers.test.ts) already exercise the only externally-influenced input (settings.saturday.layers, file paths) adequately from a correctness standpoint.
- If QA wants a defense-in-depth check: confirm a glob pattern with many repeated wildcard/globstar segments in settings.saturday.layers doesn't cause a noticeable lint slowdown — expected to pass cleanly given minimatch@11.0.33 is patched against the catastrophic-backtracking classes, but it's a cheap test to add if there's time.

## Notes for Tech Writer

None
