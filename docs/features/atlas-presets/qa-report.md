---
feature: "atlas-presets"
bounded_context: ""
domain_terms: ["Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node"]
files_touched: ["packages/saturday-atlas/tests/matchers.test.ts", "packages/saturday-atlas/tests/config-schema.test.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/tests/scanner.test.ts"]
issue_refs: []
linked_adrs: []
linked_kis: []
---

# QA Report: atlas-presets

## Test Files Created

None

## Test Files Modified

- packages/saturday-atlas/tests/matchers.test.ts
- packages/saturday-atlas/tests/config-schema.test.ts
- packages/saturday-atlas/tests/cli.test.ts
- packages/saturday-atlas/tests/scanner.test.ts

## Test Files Deleted

None

## Coverage Summary

- Acceptance criteria covered: 23/23
- Total new tests: 10
- Statement coverage, lowest unit: **98.3%** (`packages/saturday-atlas/src/config`)
  - `packages/saturday-atlas (overall)`: 98.6%
  - `packages/saturday-atlas/src/config`: 98.3%
  - `packages/saturday-atlas/src/domain`: 100.0%
  - `packages/saturday-atlas/src/report`: 100.0%
  - `packages/saturday-atlas/src/scan`: 98.3%

## Test Results

- Passed: 158
- Failed: 0
- Skipped: 0

## Accessibility Check

- No new interactive controls were added for this feature — the new UI surface (the 'No layer' column header, the 'Placed by: <rule>' detail-panel line, and the preset summary appended to the report's subline) is informational text rendered through the existing report shell's already-keyboard-reachable structure.
- The new 'unmapped' node-kind colour swatch follows the existing per-kind swatch pattern, which always pairs the colour with a text kind label next to it — state is never conveyed by colour alone.

## Bugs Found

- Two acceptance scenarios had no automated coverage: 'raw-locator-in-page and assertion-in-model also apply to the Partial layer' (and that every other smell, e.g. god-page, stays page-only) and 'test-bypasses-model fires only when the layer map has placed at least one Site, Flow, or Page class' (the silent case specifically). The implementation was already correct — this was a test-coverage gap, not an implementation defect.: Added two new describe blocks to tests/scanner.test.ts: 'smell scope on the Partial layer' (raw-locator-in-page fires for a BasePartial-extending class, does not fire for a BaseElement-extending class, and god-page never fires for an oversized Partial class) and 'test-bypasses-model gating on whether any model class is mapped' (silent with zero mapped Site/Flow/Page classes, fires once one Page class is mapped).
- The security-reviewer's MEDIUM finding (unbounded matcher-string length, fixed via MAX_MATCHER_LENGTH in src/config/matchers.ts and src/config/schema.ts) shipped with its fix applied but the two verification tests the security-reviewer specified were never added.: Added 'accepts/rejects a glob at/over the maximum length' to tests/matchers.test.ts and 'rejects/accepts an extends matcher at/over the maximum matcher length, naming the field' to tests/config-schema.test.ts, matching the existing MAX_LAYER_RULES test's structure as the security-reviewer requested.
- The acceptance scenario '--preset on the command line overrides the Preset named in atlas.config.json' only had a test for overriding auto-detection (tests/cli.test.ts 'honours --preset to override auto-detection'), not for overriding a preset explicitly named in atlas.config.json, which is the literal scenario given/when/then.: Added 'honours --preset to override a preset named in atlas.config.json' to tests/cli.test.ts: writes a config naming 'saturday', passes '--preset page-object', asserts the flag wins.

## Known Gaps

- With no config, the saturday preset MUST reproduce today's exact result on fixtures/tangled-suite: 18 green, 1 amber, 4 red edges, and the same findings as before this feature.: Verified the developer's deviation note is accurate: the pre-feature baseline on fixtures/tangled-suite is actually 23 good / 1 sideways / 4 wrong edges, not 18/1/4 — the figure in the spec and analysis.md does not match the fixture that exists in the repo. tests/scanner.test.ts does not assert the literal spec figure; it asserts every individual edge verdict and the exact finding-rule set by name, which I confirmed still passes unchanged and is the real regression guard (byte-for-byte identical to the stashed pre-feature build, per the developer's note). No test was altered to chase the stale '18/1/4' figure — doing so would have required weakening or replacing a real assertion with no source-code evidence that behavior changed, which test-repair-contract.md forbids. This needs a human decision: correct the figure at the spec/analysis level, or confirm the fixture was already at 23/1/4 before this feature and the spec was simply wrong from the start.

## Notes for Tech Writer

- Document atlas.config.json's three keys (preset, layers, _comment) and the three Matcher kinds (extends, name, path) — DOMAIN_DICTIONARY.md already has the canonical terms (Layer map, Preset, Layer rule, Matcher, Unmapped node) added by the developer; reuse them verbatim.
- Document the preset auto-detection order (saturday > playwright-fixtures > page-object > saturday default) and that --preset and atlas.config.json's preset key both override it, with --preset taking precedence over the config file.
- Document saturday-atlas init <dir>: writes a starter atlas.config.json with the detected preset and one example layers rule; refuses (exit 2) to overwrite an existing config file.
- Document that name/path matchers are glob-only (*, **) with a 300-character length cap and no regex syntax, no absolute paths, and no '..' segments — config is parsed as inert data, never executed.
- Note for the README: fixtures/page-object-suite and fixtures/playwright-fixtures-suite are new fixture suites demonstrating the two non-Saturday presets, each with exactly one deliberate wrong-direction dependency for the report to surface.
