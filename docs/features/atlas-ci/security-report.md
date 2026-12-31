---
feature: "atlas-ci"
bounded_context: ""
domain_terms: ["Site model", "Atlas", "Finding"]
files_touched: []
issue_refs: ["atlas-ci"]
linked_adrs: []
linked_kis: []
---

# Security Review: atlas-ci

## Threat Model Summary

This slice only changes .github/workflows/packages.yml: it adds a Playwright-browser-install step, routes saturday-atlas's existing test/test:page suites into build-and-test, runs the Atlas CLI's scan command against the apps/ye-olde-magic-shop fixture app with no --fail-on, uploads the two report files as a build artifact via a SHA-pinned actions/upload-artifact, and adds a workflow-level permissions: contents: read block. There is no new auth, session, API endpoint, or secret handling. The one trust boundary worth examining is pull_request from a fork: build-and-test runs on that trigger, so I verified the new steps cannot reach any secret and that attacker-controlled content scanned from a fork's own app source cannot escape into script execution in the artifact a maintainer later opens. Both checks pass. No Critical, High, Medium, or Low findings requiring a fix; one INFO observation recorded for completeness. No code changes were needed at this stage.

## Dependency Audit

- No new dependencies were introduced by this slice — only .github/workflows/packages.yml changed; saturday-atlas's own dependencies (playwright, vitest, tsup, @playwright/test) were added in a prior slice and are unchanged here.
- Ran `pnpm audit --prod` at the repo root for completeness: 37 pre-existing vulnerabilities (2 critical, 15 high, 17 moderate, 3 low) exist repo-wide. The criticals are proxy-addr (via apps/mock-api > express) and protobufjs (via packages/saturday-cucumber-otel-formatter's OpenTelemetry exporter chain) — neither is in @orieken/saturday-atlas or reachable from this CI diff. Pre-existing, out of scope for a CI-config-only change; should be tracked as separate tech debt, not a blocker here.

## STRIDE Analysis

None

### Spoofing

No identity, session, or auth logic is introduced or touched. CI job identity is the GitHub Actions runner itself — no spoofable principal in this diff.

### Tampering

Verified via `git ls-remote --tags` that the new actions/upload-artifact SHA pin (cf430e030ddbb5b0abf93d22962f4752f3646cd9) is the real commit for tag v7.0.2, not a lookalike. Read every new run: step and confirmed all arguments are static literals — no PR-controlled string (title, branch name, body) is interpolated into a shell step, so the classic GitHub Actions script-injection pattern does not apply here.

### Repudiation

No change to audit posture — GitHub Actions' own run log already captures every new step; nothing here needs an additional trail.

### Information Disclosure

Read the full packages.yml to confirm build-and-test (which runs on pull_request, including from forks) never references a secret — NODE_AUTH_TOKEN only exists in the unrelated publish job, which stays gated to push-to-main. Also read packages/saturday-atlas/src/report/template.ts and render.ts, since the new scan step feeds attacker-reachable content (a fork PR's own apps/ye-olde-magic-shop source: file names, selectors, element names) into an HTML artifact a maintainer may later open locally. render.ts escapes '<', U+2028 and U+2029 before inlining the JSON payload into a <script type=application/json> block, and template.ts's client script only ever uses textContent/setAttribute — never innerHTML — when rendering that data. A crafted name like `</script><script>` cannot break out or execute. No PII or credentials flow into the artifact; it is purely a dependency-graph summary of a test fixture app.

### Denial of Service

None of the new steps set timeout-minutes, matching every pre-existing step in this job — not a regression this diff introduces. A hung scan or test burns CI minutes only; no secret or production system is reachable from build-and-test, so the blast radius is cost/availability of the runner, not data exposure.

### Elevation of Privilege

The new workflow-level `permissions: contents: read` block (none existed before) is a net privilege reduction — it scopes GITHUB_TOKEN to read-only across both jobs, including the one a fork PR can trigger. Confirmed this doesn't break anything the new steps need: actions/upload-artifact authenticates through the Actions service's own token, not the contents scope, so read-only is sufficient.

## Findings

### [INFO] — Pre-existing unpinned action tags remain on floating versions
**Location**: `.github/workflows/packages.yml:16,18,22`
**Threat category**: Tampering
**Description**: actions/checkout@v4, pnpm/action-setup@v3, and actions/setup-node@v4 are still floating tags rather than pinned SHAs. This predates the current diff, is explicitly out of the intake's scoped paths and analysis.md's Developer Tasks, and implementation-notes.md already flags it as an intentional deferral rather than an oversight. Recording it here only so it isn't lost: the two new actions in this diff (none, besides the already-SHA-pinned upload-artifact) comply with iac-conventions.md's pinning rule, but the job as a whole does not yet.
**Fix applied**: Recommendation only
**Verification**: No action required for this slice. A future hardening pass can pin these three via the same `git ls-remote --tags` + trailing version-comment convention already used for upload-artifact.

## Files Modified

None

## Security Checklist

- [x] build-and-test (fork-triggered pull_request) cannot reach NODE_AUTH_TOKEN or any other secret through the new steps
- [x] New actions/upload-artifact SHA pin verified against the real upstream v7.0.2 tag
- [x] Workflow-level permissions: contents: read scopes GITHUB_TOKEN to least privilege for both jobs
- [x] No PR-controlled string is interpolated into a run: shell step (script-injection check)
- [x] Atlas HTML report escapes scanned data before embedding it, preventing script injection via a fork's own crafted file/selector names
- [x] Dependency audit run for any new dependencies introduced by this slice — No new dependencies were introduced; pre-existing repo-wide pnpm audit findings are unrelated to this change (see dependencyAudit).
- [x] publish job (holds NPM_TOKEN) left untouched and still gated to push-to-main only

## Notes for QA

- No security-driven test additions are needed for this slice. If you want extra confidence, confirm a forked-repo pull_request run completes build-and-test successfully without NPM_TOKEN being set (it shouldn't need it), and confirm the publish job still does not run on that event.

## Notes for Tech Writer

- Worth a one-line mention in CI/README docs: build-and-test now publishes a `saturday-atlas-ye-olde-magic-shop` artifact (atlas.html + atlas.json) on every run, and the workflow now carries an explicit `permissions: contents: read` block.
