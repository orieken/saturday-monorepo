---
feature: "atlas-type-resolver"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: []
issue_refs: ["intake/atlas-type-resolver", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Security Review: atlas-type-resolver

## Threat Model Summary

Saturday Atlas is a local, offline CLI static-analysis tool: it takes a directory argument from its own invoker, reads .ts files from disk, builds an in-memory ts.Program/ts.TypeChecker over exactly that file set, and writes an HTML/JSON report to paths the same invoker chose. There is no network listener, no authentication, and no multi-tenant data — the user running the CLI and the user supplying the scanned directory and output paths are the same principal. This is a re-review: the code hasn't changed since the prior security-report.md was written (verified via git status and file mtimes, all predating that report), so this pass re-verifies the same claims directly against current source rather than assuming them. Re-confirmed directly: program.ts's CompilerHost (getSourceFile/fileExists/readFile/resolveModuleNames) resolves everything against the in-memory map built by source-files.ts's walk and never touches disk itself; resolveRelative requires the resolved candidate to already be a key in that map (posix.normalize on a '../' escape never matches a map key, since map keys are built from relative(root, absolute) on real in-root paths only), so neither a bare package specifier nor an out-of-scope relative import can pull the checker's universe outside the scanned root. source-files.ts's escapesRoot() (lstatSync + realpathSync) rejects any symlink, at any depth, whose real target falls outside the scanned root. report/template.ts (unchanged by this diff) renders every scanned-suite value via textContent/setAttribute/createElement only, and report/render.ts escapes '<' and U+2028/U+2029 in the embedded JSON payload, so a scanned file's name or source line cannot execute or break out of the generated report's <script> tag. No Critical or High findings. Two Low findings are recorded: the pre-existing TOCTOU between the symlink check and the later read (accepted risk, documented in the earlier report), and a newly-noted uncaught ENOENT crash on a dangling symlink inside the scanned tree (already flagged by code-reviewer as a non-blocking craft smell across two review cycles — this review classifies its security impact as a Low-severity local DoS, not a disclosure, since it fails by crashing rather than leaking).

## Dependency Audit

- No new dependencies and no changes to packages/saturday-atlas/package.json or pnpm-lock.yaml in this diff (confirmed via git diff --stat against both paths — empty).
- Workspace-level pnpm audit findings (2 critical, 15 high, 17 moderate, 3 low) all resolve through packages this feature does not touch (apps/mock-api's express/body-parser/qs chain, saturday-cucumber-otel-formatter's protobufjs chain) — pre-existing monorepo debt outside this feature's scope, not a gate here.

## STRIDE Analysis

None

### Spoofing

No identity or session concept exists. The CLI runs as whichever OS user invokes it, against files that user can already read. Nothing to spoof.

### Tampering

Re-verified whether a scanned suite's own content can make the type checker or file walker read/resolve outside the scanned directory. program.ts's CompilerHost resolves every import only against the in-memory map from source-files.ts's walk and never touches disk; resolveRelative requires the candidate to already be a map key, so '../' traversal and bare specifiers both resolve to undefined. source-files.ts's escapesRoot() (lstatSync + realpathSync at every recursion depth) blocks any symlink whose real target escapes the scanned root.

### Repudiation

Not applicable — a local, single-user CLI run with no multi-party actions to attribute or deny, and no audit-trail requirement.

### Information Disclosure

Egress check: no outbound network calls anywhere in the scan or render path (no fetch/http/exec in program.ts, class-index.ts, dependencies.ts, text-smells.ts, scanner.ts, source-files.ts, cli.ts) — no destination for scanned-suite content to leak to. Rendering check: report/template.ts uses textContent/setAttribute/createElement exclusively (no innerHTML), and report/render.ts escapes '<' and line-separator characters in the embedded JSON before it's parsed back out, so scanned content can't execute as markup or script when a reviewer opens the report.

### Denial of Service

Checked the new per-line regexes in text-smells.ts (TEST_BYPASS_PATTERN, RAW_LOCATOR_PATTERN, HARD_WAIT_PATTERN) for catastrophic backtracking — none has nested or overlapping quantifiers, all linear in line length. Checked that COMPILER_OPTIONS (noLib: true, types: [], skipLibCheck: true) plus the host's map-only I/O prevent the type checker from pulling in unbounded external type definitions or walking node_modules. Newly checked: escapesRoot() calls realpathSync on any symlink without a try/catch — a dangling/broken symlink inside a scanned suite throws ENOENT uncaught, crashing the whole scan rather than skipping the entry. Relevant because the stated threat model includes scanning a third-party/untrusted suite (e.g. in CI); impact is a failed scan, not data exposure. The spec's 5s budget on apps/ye-olde-magic-shop is QA's/performance-engineer's measurement, not security's to re-verify.

### Elevation of Privilege

No privilege levels exist in this tool — it reads what its OS user can already read and writes where its OS user can already write. Not applicable.

## Findings

### [LOW] — TOCTOU window between symlink-escape check and file read
**Location**: `packages/saturday-atlas/src/scan/source-files.ts:21-28,47-51`
**Threat category**: Tampering
**Description**: escapesRoot() calls lstatSync then realpathSync to confirm a path isn't a symlink escaping the scanned root, but readSourceFiles() reads the file's content afterward via readFileSync in the same .map chain. Between the check and the read, a local actor with write access to the scanned directory could swap a validated regular file for an escaping symlink. Exploiting this requires the attacker to already have filesystem write access to the exact directory being scanned at scan time, under the same user that owns it — the same local-attacker model in which they could simply read the target file directly without this tool. Carried forward unchanged from the prior security review; re-verified against current source.
**Fix applied**: Recommendation only — accepted as Low risk. Does not cross this tool's actual trust boundary (same-user, same-machine, local dev/CI tool scanning its own working tree); closing it would require re-reading every file through its already-validated real path instead of its directory-relative one, a larger refactor than this Low's risk justifies.
**Verification**: Not applicable — documented as an accepted risk, not a fix QA needs to verify.
### [LOW] — Dangling symlink inside the scanned tree crashes the scan (uncaught ENOENT)
**Location**: `packages/saturday-atlas/src/scan/source-files.ts:47-51`
**Threat category**: Denial of Service
**Description**: escapesRoot() calls realpathSync(absolute) once lstatSync confirms a symbolic link, with no try/catch. A symlink whose target doesn't exist (dangling/broken) makes realpathSync throw ENOENT, which propagates uncaught and crashes the entire scan instead of skipping that one entry. The threat model this slice documents explicitly includes scanning a third-party/untrusted suite (e.g. in CI); a suite containing a single broken symlink can deny the scan to every caller, not just itself. Impact is bounded to an ungraceful failure (exit via uncaught exception, no partial report, no data exposure) — it fails closed, consistent with code-reviewer's own characterization of this gap as 'a robustness gap not a security regression.' code-reviewer has flagged this same gap twice across review cycles as a non-blocking craft smell (Guard Clause / defensive) with an explicit instruction to wrap the call in try/catch; this review concurs it is not blocking but records it from the DoS angle since it wasn't previously assessed for security impact.
**Fix applied**: Not applied this pass — Low severity, no direct exploit path beyond an ungraceful scan failure, and code-reviewer has already deferred this exact fix as non-blocking for this slice twice. Fixing it now without coordinating with that deferred decision would duplicate or conflict with the developer's own backlog item for the same line.
**Verification**: Not applicable — tracked as tech debt alongside the existing code-reviewer feedback item on the same function.

## Files Modified

None

## Security Checklist

- [x] Path traversal via scanned-suite symlinks is blocked (file and directory, any depth)
- [x] Type-checker module resolution cannot read or resolve outside the scanned file set
- [x] Generated HTML report encodes all scanned-suite content via textContent/setAttribute/createElement, never innerHTML
- [x] Embedded JSON payload escapes '<' and line-separator characters so scanned content cannot close the containing <script> tag
- [x] No new dependencies introduced; no dependency-audit gate triggered by this feature
- [x] No network egress exists in the scan or render path
- [x] No secrets, tokens, or credentials handled by this feature
- [x] CLI argument handling (--out/--json/--fail-on) only affects the invoking user's own filesystem; not a trust-boundary crossing
- [ ] TOCTOU between symlink-escape check and later file read — Accepted as Low risk — same-user/same-machine trust boundary; see findings.
- [ ] Dangling symlink causes uncaught crash instead of a skipped entry — Accepted as Low risk (DoS, fails closed, no data exposure); already tracked by code-reviewer as a non-blocking fix for source-files.ts's escapesRoot().

## Notes for QA

- Security review found no Critical or High findings and applied no code changes this pass — proceed without a required re-check of this package.
- Two Low findings are documented, not fixed: the pre-existing TOCTOU on the symlink-escape check, and a dangling-symlink ENOENT crash. Neither needs QA verification; the latter overlaps with code-reviewer's own non-blocking feedback item on source-files.ts.
- The spec's own acceptance criterion — scanning apps/ye-olde-magic-shop in under 5s — is a QA/performance measurement, not something this review re-verified; confirm it's covered by qa-report.md.

## Notes for Tech Writer

- No security-relevant behavior changed that needs user-facing documentation — the symlink-escape protection in source-files.ts is an internal hardening detail already explained by its own code comment, not CLI-visible behavior.
