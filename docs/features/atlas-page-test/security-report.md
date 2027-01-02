---
feature: "atlas-page-test"
bounded_context: ""
domain_terms: ["Atlas", "AtlasNode", "AtlasEdge", "Finding"]
files_touched: []
issue_refs: ["intake/atlas-page-test", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Security Review: atlas-page-test

## Threat Model Summary

This slice adds only test files (tests/render.test.ts, tests/page.spec.ts) plus a one-line fixture addition and a devDependency/script wiring (@playwright/test, playwright.config.ts, package.json 'test:page'). No production source in src/report or src/scan was touched. The one real trust boundary in this package is pre-existing and unchanged by this slice: scanDirectory() reads arbitrary TypeScript source from a target repo, and renderAtlasPage() embeds extracted strings (selectors, snippets, file paths) into a single self-contained HTML file a human later opens in a browser. A malicious selector or snippet in the scanned suite is attacker-controlled data crossing into that HTML. The existing mitigation (verified by reading the code, not just the tests) is render.ts's JSON escaping of '<' before embedding (preventing the embedded <script type="application/json"> block from being closed early) and template.ts's client script, which renders every atlas-derived value via textContent/setAttribute only — no innerHTML, no eval, no template-literal interpolation into markup. This slice's new page.spec.ts test ('renders a <script>-bearing selector as literal text and runs no script') and render.test.ts test ('cannot be closed early by a selector from the scanned suite') are genuine regression tests against that control: they'd fail if the escaping or the textContent discipline regressed. The generated page makes zero network requests (also newly asserted), so even a successful DOM-injection would have no exfiltration path from this artifact as currently used. No auth, no session, no API endpoint, no secret handling, and no server exists in this feature.

## Dependency Audit

- pnpm audit --audit-level=high run against the whole monorepo: 149 existing findings (11 critical, 64 high, 63 moderate, 11 low), none attributable to this slice's new dependency.
- The new devDependency this slice introduces, @playwright/test ^1.65.1, and playwright (already present, unchanged version) do not appear as the source package in any audit finding — grep for 'playwright' in the audit output only matches an unrelated, pre-existing package (saturday-playwright-k6-exporter's eslint toolchain), not saturday-atlas.
- All findings are pre-existing, unrelated monorepo dependencies (e.g. handlebars via ts-jest, js-yaml via eslint/@istanbuljs chains in other packages) — out of scope for this feature and not introduced by it.

## STRIDE Analysis

None

### Spoofing

No identity, session, or service-to-service auth exists in this feature — a local file:// HTML report has no principal to spoof. Not applicable.

### Tampering

Checked whether attacker-controlled content from a scanned suite (selectors, snippets) can alter the rendered page's structure or execute as script. Read render.ts and template.ts directly: JSON embedding escapes '<' to prevent early </script> termination, and the client script builds all DOM nodes via el()/html() helpers that only ever call textContent or setAttribute on scanned-suite-derived values, never innerHTML or a template-literal into markup. The new tests in page.spec.ts and render.test.ts exercise exactly this with a literal '<script>alert(1)</script>' selector and confirm no script tag appears and no dialog fires.

### Repudiation

No audit trail requirement — this is a local, ephemeral developer report with no user actions to attribute. Not applicable.

### Information Disclosure

Checked what the generated HTML file can disclose: it embeds source file paths, line numbers, selector strings and code snippets from the scanned suite — all of which are the scanned repo's own source, not secrets, and the report is a local file the same user who ran the scan already has full read access to. Checked egress: 'makes zero network requests once the page has loaded' is now asserted (page.spec.ts), and the report has no fetch/XHR/websocket code at all, so there is no channel for the embedded data to leave the machine even if DOM injection succeeded.

### Denial of Service

Checked the 200-node synthetic-atlas size budget test (render.test.ts) — measured 169,507 bytes against a 1 MiB budget, so the generator does not produce unbounded output for a bounded input size. No network calls, so no amplification surface. Not a concern for test-only infrastructure.

### Elevation of Privilege

No roles or permission checks exist in this feature — a local static file has no privilege boundary to elevate across. Not applicable.

## Findings

None

## Files Modified

None

## Security Checklist

- [x] No production source code was modified by this stage — Confirmed via git diff and code-review-report.md — only test files, a fixture line, package.json, and a new playwright.config.ts changed.
- [x] Existing script-injection mitigation (JSON '<' escaping + textContent/setAttribute-only rendering) verified intact by direct code read, not just by the new tests
- [x] New tests proving the mitigation (literal <script> selector renders as text, zero dialogs, zero network requests) are genuine regression tests, not vacuous passes — page.spec.ts asserts dialogFired === false and zero <script> tags under #panel; render.test.ts asserts exactly 2 </script> occurrences in the whole page and that the embedded JSON round-trips the raw selector string unescaped-for-meaning.
- [x] pnpm audit shows no new Critical/High CVE attributable to the new @playwright/test devDependency
- [x] No secrets, tokens, or credentials introduced in package.json, playwright.config.ts, or the test files
- [x] No auth/session/API-endpoint surface exists in this feature requiring STRIDE depth beyond the above

## Notes for QA

- No Critical/High findings — nothing blocks QA.
- The security-relevant regression tests ('renders a <script>-bearing selector as literal text and runs no script' in page.spec.ts; 'cannot be closed early by a selector from the scanned suite' in render.test.ts) were verified by reading the implementation, not re-run — re-running the suite to confirm green is QA's normal job, not duplicated here.
- If a future slice adds any network call, remote fetch, or server to the atlas report, the Information Disclosure (egress) analysis above should be redone — it currently relies on the report having zero network surface.

## Notes for Tech Writer

None
