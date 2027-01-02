---
feature: "golden-flows"
bounded_context: ""
domain_terms: ["Flow"]
files_touched: []
issue_refs: ["golden-flows"]
linked_adrs: []
linked_kis: []
---

# Security Review: golden-flows

## Threat Model Summary

This feature registers two Flow classes (LoginFlow, CheckoutFlow) in the Saturday-framework Site-Centric test harness for the ye-olde-magic-shop demo app, plus a site-level unit test. It introduces no application code, no new auth mechanism, no API endpoint, and no dependency changes. LoginFlow orchestrates the pre-existing, unmodified LoginPage.login() method with email/password supplied by the caller; CheckoutFlow sequences pre-existing HomePage/CartPage methods. The feature spec explicitly declares 'Trust Boundaries: None — test credentials only, from the existing fixtures,' and step definitions (the only place real or stubbed credentials would be supplied) are out of scope for this order. Reviewed login.flow.ts, checkout.flow.ts, their unit tests, magic-shop.site.ts's diff, magic-shop.site.spec.ts, and the underlying LoginPage/HomePage/CartPage methods they call. No new attack surface was introduced.

## Dependency Audit

- No new dependencies or package manifest changes in this diff (package.json, pnpm-lock.yaml untouched) — pnpm audit findings in the workspace are pre-existing, unrelated transitive advisories (e.g. cucumber's diff dep, rollup, brace-expansion) and are out of scope for this feature.

## STRIDE Analysis

None

### Spoofing

No new authentication mechanism. LoginFlow calls the existing, unmodified LoginPage.login() — credential verification logic itself is untouched and out of scope for this order.

### Tampering

Flow params are narrowed via `params as unknown as X` with no runtime validation, identical to the established pattern in the already-registered draw-line.flow.ts. Params originate from internal test/step-definition code, not untrusted external input, so this is pre-existing convention, not a regression introduced here.

### Repudiation

Not applicable — test-automation orchestration code with no audit or logging surface, and none expected at this layer.

### Information Disclosure

Checked both flow files and their unit tests for hardcoded secrets or credential logging. The only credential-shaped values ('wizard@example.com' / 'abracadabra') are stub literals in the unit test, never logged, persisted, or transmitted by the flow code itself.

### Denial of Service

No loops over user-controlled data and no new external/network calls; CheckoutFlow's 'random' branch delegates to HomePage.addRandomProductToCart(), which is pre-existing and bounded by the page's own item count.

### Elevation of Privilege

Not applicable — no authorization or role logic in scope; this is a UI test driver over a demo app, not an application permission boundary.

## Findings

None

## Files Modified

None

## Security Checklist

- [x] No hardcoded secrets in new files
- [x] No new auth/session logic introduced — LoginFlow delegates entirely to the pre-existing, unmodified LoginPage.login()
- [x] No new API endpoints or external network calls
- [x] No PII or credentials logged or persisted
- [x] Dependency audit for new packages — No new dependencies introduced by this feature

## Notes for QA

- No security findings block QA. Flows are thin orchestration wrappers over existing, already-reviewed page methods — normal functional testing is sufficient.

## Notes for Tech Writer

None
