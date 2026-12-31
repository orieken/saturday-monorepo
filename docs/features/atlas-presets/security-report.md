---
feature: "atlas-presets"
bounded_context: ""
domain_terms: ["Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node", "Atlas", "Layer"]
files_touched: ["packages/saturday-atlas/src/config/matchers.ts", "packages/saturday-atlas/src/config/schema.ts"]
issue_refs: ["intake/atlas-presets"]
linked_adrs: []
linked_kis: []
---

# Security Review: atlas-presets

## Threat Model Summary

Saturday Atlas is a one-shot, local, no-network CLI. The only new trust boundary this feature introduces is atlas.config.json: a repository-sourced file read by src/config/schema.ts and src/config/matchers.ts. Both are source-text-scanned by tests/config-trust-boundary.test.ts to contain no eval/new Function/new RegExp/require/fetch/node:net/node:http/node:child_process, and the glob matcher is hand-rolled with memoized backtracking (no ReDoS) and a 500-rule cap (no unbounded rule count). The only mutating operation (init) is existence-checked before a single non-truncating write, so a retried init cannot corrupt an existing config. Report rendering (template.ts/render.ts) uses textContent/setAttribute exclusively and JSON-escapes '<' and line separators in the embedded data script, so repo-controlled strings (class names, placedBy labels, preset reasons) cannot break out of the HTML/script context even though this file was not itself modified by this feature. No auth, no session, no multi-user data, no PII in scope. One residual gap found and fixed: individual matcher strings (name/path globs, extends base-class names) had no length bound, so while rule *count* and '**' backtracking were already bounded, an adversarial config could still use very long strings (e.g. megabytes) per rule, up to 500 times, to inflate per-class matching cost — a defense-in-depth gap against the same trust boundary the team had already partially hardened. Fixed directly by capping every matcher string to 300 characters in the same ConfigError/exit-2 pattern already used for every other schema violation.

## Dependency Audit

- No new dependency was added by this feature (confirmed via git status: packages/saturday-atlas/package.json and pnpm-lock.yaml are unchanged) — pnpm audit against a diff with zero dependency changes has nothing new to assess.

## STRIDE Analysis

None

### Spoofing

No auth, session, or identity concept exists anywhere in this CLI tool or its new config surface — not applicable.

### Tampering

atlas.config.json (repo-sourced, untrusted) is the only new input crossing a trust boundary. Verified schema.ts/matchers.ts reject unknown keys/layers/presets, regex metacharacters, absolute paths and '..' segments, and (after this review's fix) overlong matcher strings — all with exit 2 naming the field, no partial trust. init.ts's existence-check-then-single-write prevents a corrupted/partial atlas.config.json from a retried init.

### Repudiation

Not applicable — a local one-shot CLI with no multi-user audit requirement. The one informational control already present (LayerMap.warnUnmatchedUserRules writing to stderr) is a usability signal, not an audit trail, and doesn't need to be one here.

### Information Disclosure

Checked both directions. Read: config parsing never reads outside the scanned root (assertSafePath rejects absolute and '..' paths) and performs no network call. Write: report/template.ts and render.ts (not modified by this feature, but newly carrying preset/presetReason/placedBy strings sourced from repo content) render everything via textContent/setAttribute and JSON-escape '<', U+2028, U+2029 in the embedded data — no HTML/script injection path for a malicious class name, glob label, or preset reason. No PII, credentials, or secrets are read, generated, or logged anywhere in this feature's scope.

### Denial of Service

This is where the review's effort concentrated, since performance-engineer had already flagged two risks here. Verified: (1) matchGlob's '**' matching is iteratively memoized by (patternIndex, valueIndex), bounded polynomial not exponential — tests/matchers.test.ts has a dedicated bounded-time case; (2) MAX_LAYER_RULES=500 bounds rule count. Found and fixed: no prior bound existed on the *length* of an individual name/path glob or extends base-class string, so 500 rules at adversarial string length could still inflate per-class matching cost well beyond the realistic case the <100ms NFR test exercises. Added MAX_MATCHER_LENGTH=300 enforced in assertSafeGlob (covers name and, via assertSafePath, path) and directly in schema.ts's extends branch.

### Elevation of Privilege

No roles, permissions, or privilege levels exist in this tool — not applicable. The only privilege-adjacent property is init.ts's self-restriction to atlas.config.json under the given directory, which it does not exceed.

## Findings

### [MEDIUM] — Unbounded matcher string length allows adversarial-length atlas.config.json to inflate per-class matching cost
**Location**: `packages/saturday-atlas/src/config/matchers.ts:15 (assertSafeGlob), packages/saturday-atlas/src/config/schema.ts:84 (parseMatcher, 'extends' branch)`
**Threat category**: Denial of Service
**Description**: schema.ts's MAX_LAYER_RULES already bounds the number of layers rules an untrusted atlas.config.json may declare, and matchers.ts's matchSegments already bounds '**'-segment backtracking — both were correctly identified and closed per performance-engineer.md. However, no bound existed on the length of any individual matcher string (a 'name'/'path' glob, or an 'extends' base-class name). A config with up to 500 rules, each carrying a multi-megabyte string, would pass validation and be matched against every declared class in the scanned suite once per scan, multiplying cost by rule count and class count with no ceiling — the same class of risk (cost proportional to attacker-controlled input size) the existing rule-count and backtracking bounds exist to prevent, just via the dimension they didn't cover.
**Fix applied**: Added `MAX_MATCHER_LENGTH = 300` to matchers.ts and enforced it in assertSafeGlob (covering both 'name' matchers directly and 'path' matchers via assertSafePath's call to assertSafeGlob), and added the same check directly in schema.ts's parseMatcher for the 'extends' baseClass string, which never reaches assertSafeGlob. Both throw the existing ConfigError naming the field, preserving the established exit-2-with-field-name pattern used for every other schema violation.
**Verification**: qa-engineer can add a case to tests/matchers.test.ts asserting assertSafeGlob throws ConfigError for a 301+-character glob, and a case to tests/config-schema.test.ts asserting parseConfig throws for a layers[0].extends value over 300 characters, naming the field — following the exact pattern of the existing 'rejects more than the maximum number of layers rules' test for MAX_LAYER_RULES.

## Files Modified

- packages/saturday-atlas/src/config/matchers.ts
- packages/saturday-atlas/src/config/schema.ts

## Security Checklist

- [x] atlas.config.json parsed as inert data: no eval/Function/RegExp/require/fetch/network/child_process — Verified by direct read of schema.ts and matchers.ts plus the existing tests/config-trust-boundary.test.ts source-text scan.
- [x] Glob matching has no ReDoS-equivalent backtracking blowup — matchSegments memoizes failed (patternIndex, valueIndex) states; tests/matchers.test.ts has a dedicated bounded-time multi-'**' case.
- [x] Config rejects absolute paths and '..' segments — assertSafePath checks both, including Windows drive-letter absolute form.
- [x] Config rejects regex metacharacters outside '*'/'**' — DISALLOWED_CHARACTERS rejects every character the glob dialect doesn't define; linear-time test, no catastrophic backtracking risk in the checking regex itself.
- [x] Unbounded rule count is capped — MAX_LAYER_RULES = 500, enforced in schema.ts's parseLayers.
- [x] Unbounded per-rule string length is capped — Gap found this review; fixed via MAX_MATCHER_LENGTH = 300 in matchers.ts, applied to name/path (via assertSafeGlob) and extends (directly in schema.ts).
- [x] init.ts cannot produce a partial/corrupted atlas.config.json on retry — existsSync check before the single, non-truncating writeFileSync.
- [x] Report rendering escapes repo-controlled strings (class names, placedBy, preset reason) against HTML/script injection — template.ts uses textContent/setAttribute exclusively; render.ts JSON-escapes '<', U+2028, U+2029 before embedding. Neither file was modified by this feature, but both now carry new fields (preset, presetReason, placedBy) sourced from repo content, so this was re-verified for this feature's new data flow specifically.
- [x] No secrets, credentials, or PII are read, generated, or logged — Feature has no such data in scope.
- [x] No new dependency introduced (pnpm-lock.yaml / package.json diff) — Verified via git status — both files unchanged.

## Notes for QA

- Add a test to tests/matchers.test.ts: assertSafeGlob throws ConfigError for a glob longer than 300 characters (e.g. 'a'.repeat(301)).
- Add a test to tests/config-schema.test.ts: parseConfig throws for a layers[0] rule whose 'extends' value exceeds 300 characters, with the error naming 'layers[0].extends' — mirror the existing MAX_LAYER_RULES test's structure.
- The existing <100ms timing test (apps/ye-olde-magic-shop, no pathological input) is unaffected by this fix — the new length check is a cheap comparison on the already-read string, not a new pass over the data.
- No other security-relevant gaps found. The two code-reviewer non-blocking items (callsTestExtend matching any bare '.extend()' call, and fixture nodes not appearing as edge endpoints) are functional/precision concerns, not security findings — they don't weaken the trust boundary or create an exploit path, so this review does not escalate them.

## Notes for Tech Writer

- If packages/saturday-atlas/README.md documents the atlas.config.json schema's constraints (per analysis.md's Tech Writer Task 1), include the per-matcher 300-character length limit alongside the already-planned documentation of the 500-rule cap and the '*'/'**'-only glob syntax, so a user hitting the new ConfigError understands it's a deliberate bound, not a bug.
