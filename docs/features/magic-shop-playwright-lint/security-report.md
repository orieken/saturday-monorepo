---
feature: "magic-shop-playwright-lint"
bounded_context: ""
domain_terms: []
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Security Review: magic-shop-playwright-lint

## Threat Model Summary

This feature adds an ESLint 9 flat-config setup with eslint-plugin-playwright and typescript-eslint to apps/ye-olde-magic-shop, plus two minor test-reliability edits (an explicit wait-for-element replacing waitUntil: 'networkidle' in login.page.ts, and an assertion-style change in inventory.steps.ts). It touches no authentication, authorization, API endpoints, user-supplied input handling, secrets, or trust boundaries — it is a dev-tooling/lint chore confined to devDependencies and test/page-object code. STRIDE categories were each considered and found not applicable to the changed surface; the only item worth recording is a dependency audit note on eslint's own pinned transitive tree, which is pre-existing upstream and not introduced by a choice this feature made.

## Dependency Audit

- pnpm audit run after the dependency additions. No Critical or High CVE is introduced BY this feature's chosen packages (eslint@9.39.5, eslint-plugin-playwright@2.12.3, typescript-eslint@8.79.0) themselves.
- eslint@9.39.5 pins minimatch@3.1.5 internally, which in turn pins brace-expansion@1.1.12 — vulnerable to several known ReDoS/DoS advisories (GHSA-3jxr-9vmj-r5cp and siblings). This is eslint's own dependency choice, not something apps/ye-olde-magic-shop's lockfile controls without a pnpm override.
- eslint@9.39.5 also pulls file-entry-cache>flat-cache>flatted@3.3.3 (GHSA-rf6f-7fwh-wjgh, prototype pollution in parse()) and @humanfs/node@0.16.7 (GHSA-p498-v437-472g, symlink-following recursive copy).
- All three are devDependency-only, exercised solely during local/CI `pnpm lint` runs against files this repo's own developers and CI control — no attacker-supplied input reaches minimatch's glob matching, flatted's cache deserialization, or @humanfs's file copy in this codebase's usage. Not an exploitable path in this context; classified LOW, tracked as tech debt pending an eslint upstream bump rather than fixed here.

## STRIDE Analysis

None

### Spoofing

No auth/session/identity code touched. login.page.ts is Playwright test-automation page-object code driving a test fixture's login form, not the application's auth implementation; the change (explicit waitFor instead of networkidle) is purely a test-timing fix and doesn't alter how credentials are submitted or verified.

### Tampering

No data mutation paths added. The eslint.config.mjs only configures lint rules; the inventory.steps.ts change strengthens an assertion (toBeEmpty check) rather than weakening or bypassing validation of test data.

### Repudiation

No audit-trail or logging behavior changed. Not applicable — no sensitive action is performed by this change.

### Information Disclosure

No new data read/write paths, no logs, no OTel spans added. eslint.config.mjs contains no secrets, paths, or internal structure disclosure.

### Denial of Service

Considered for the dependency audit findings above (ReDoS in brace-expansion, unbounded recursion in flatted) — both are dev-tooling-only and not reachable by any externally-controlled input in this repo's usage, so no DoS exposure to the running application.

### Elevation of Privilege

No authorization or role-check code touched. Not applicable.

## Findings

### [LOW] — eslint's pinned transitive dependencies carry known DoS/prototype-pollution advisories
**Location**: `apps/ye-olde-magic-shop/package.json (eslint ^9.39.5 devDependency) — transitively minimatch@3.1.5→brace-expansion@1.1.12, file-entry-cache→flat-cache→flatted@3.3.3, @humanfs/node@0.16.7`
**Threat category**: Denial of Service
**Description**: pnpm audit flags several High-severity advisories in packages eslint itself pins internally (ReDoS/stack-exhaustion in brace-expansion, prototype pollution in flatted's parse(), symlink-following in @humanfs/node's recursive copy). These only execute during local/CI lint runs over this repo's own files — no externally-controlled input reaches them — so there is no exploit path in this codebase's usage. Not introduced by this feature's own dependency choices; it is inherited from eslint 9.39.5's own lockfile.
**Fix applied**: Recommendation only
**Verification**: Re-run `pnpm audit` after a future `eslint` upgrade to confirm these transitive pins have moved; no test-side verification applies since there is no reachable attack path today.

## Files Modified

None

## Security Checklist

- [x] No hardcoded secrets/tokens/credentials introduced
- [x] No auth/session/token handling touched
- [x] No new API endpoints or trust-boundary crossings
- [x] No user-supplied input newly processed
- [x] Dependency audit run for newly added packages — No Critical/High CVE introduced by eslint, eslint-plugin-playwright, or typescript-eslint themselves; see dependencyAudit for the one LOW tech-debt item in eslint's own pinned tree
- [x] OTel/logging boundaries unaffected

## Notes for QA

- No security-driven test requirements from this review — the feature has no auth/input/API surface to verify.
- The login.page.ts navigate() change (explicit waitFor('email-input') instead of waitUntil: 'networkidle') is a test-reliability fix; confirm it doesn't introduce flakiness on slower CI runners, but this is a QA/reliability concern, not a security one.

## Notes for Tech Writer

None
