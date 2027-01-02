---
feature: "atlas-suite-files"
bounded_context: ""
domain_terms: ["Base class", "Layer", "mapped", "Instance export", "Unmapped node"]
files_touched: []
issue_refs: [".claude/factory/claims/atlas-suite-files.md (intake 1)"]
linked_adrs: []
linked_kis: []
---

# Security Review: atlas-suite-files

## Threat Model Summary

Saturday Atlas is a local static-analysis CLI: it parses the developer's own TypeScript/JavaScript test-suite files on disk into an AST-derived class graph and renders an HTML report. This iteration's change (class-index.ts, class-index.test.ts) extracts a ClassExclusions collaborator and fixes a layer-bucketing bug so two unmapped sibling classes no longer falsely exclude a mapped base class. There is no authentication, no session or token handling, no network-facing API endpoint, no database, and no secrets. The only 'input' is source code the user already has read access to in their own repository, processed in-memory and never persisted or transmitted across a trust boundary. No new dependency was introduced (pnpm-lock.yaml and package.json are unchanged). STRIDE was applied and found no exploitable surface in the changed code; this report is kept brief per the no-security-surface path in my instructions.

## Dependency Audit

- No new dependency added this iteration — pnpm-lock.yaml and package.json unchanged, confirmed via git status.

## STRIDE Analysis

None

### Spoofing

No identity, session, or service-to-service auth exists in this tool; ClassIndex/ClassExclusions operate on locally-parsed AST data with no notion of a caller identity. Not applicable.

### Tampering

Data flows from local TypeScript AST nodes (ts.ClassDeclaration) into in-memory Maps; resolveLayer/hasTwoSameLayerSubclasses only read fields already typed by the TS compiler API. No externally-tamperable data crosses into this code beyond the source files the invoking user already owns and can edit directly anyway.

### Repudiation

A local analysis CLI run by its own user has no audit-trail requirement; there is no multi-party action to repudiate. Not applicable.

### Information Disclosure

Checked both read and egress sides. Read: class/file names and line numbers are derived from the user's own local files, nothing fetched from elsewhere. Egress: the changed code performs no network call, no logging of file contents, and AtlasNode fields populated here (name, file, line, lineCount, publicMemberCount, placedBy, extends) are structural metadata, not secrets or PII; the HTML report renderer (template.ts) that later displays these fields is unchanged by this iteration.

### Denial of Service

extendsChainOf guards against cycles via a `seen` set (class-index.ts:31-36), preventing unbounded recursion on a self-referential or circular extends chain. hasTwoSameLayerSubclasses and resolveLayers iterate once over the locally-declared class set (bounded by the suite's own file count) with no unbounded loop over attacker-controlled input.

### Elevation of Privilege

No role, permission, or privilege model exists in this tool — it runs with the invoking user's own filesystem permissions and nothing more. Not applicable.

## Findings

None

## Files Modified

None

## Security Checklist

- [x] No hardcoded secrets/tokens/credentials introduced
- [x] No new dependency added (pnpm-lock.yaml / package.json unchanged)
- [x] No network call or external API surface added
- [x] No user-input-to-shell/SQL/file-path interpolation introduced
- [x] Recursive traversal (extendsChainOf) has cycle protection

## Notes for QA

- No security-driven test requirements — this is an internal refactor plus a bucketing-logic bug fix with no security surface. The existing class-index.test.ts coverage (including the new 'unmapped sibling' case) is sufficient from a security-review standpoint.

## Notes for Tech Writer

None
