Now producing the final docs-report.md artifact on stdout.

```markdown
# Documentation Report: magic-shop-playwright-lint

---
feature: "magic-shop-playwright-lint"
bounded_context: "Test Automation"
domain_terms: ["Test Automation"]
files_touched: ["apps/ye-olde-magic-shop/README.md", "docs/features/README.md"]
issue_refs: ["intake/magic-shop-playwright-lint"]
linked_adrs: []
linked_kis: []
---

## Status: PASS

## Summary

`apps/ye-olde-magic-shop` now has ESLint 9 flat-config linting with `eslint-plugin-playwright`.
`apps/ye-olde-magic-shop/README.md` gets a new `## Linting` section: what the check covers
(`flat/recommended` on `tests/**`, the same config with `test()`-block-only rules off on
`features/**` and `lib/**`), the `no-skipped-test` approval-gate note, the run command, and the
warnings-never-fail-the-run behavior. `docs/features/README.md` gets a new row for this delivery.
No `CHANGELOG.md`, ADR directory, or API surface exists in this repository for this change to
update.

## Documentation Checklist

### Always Update

- [x] **CHANGELOG.md** — Not applicable. No `CHANGELOG.md` exists at the repository root or
  inside `apps/ye-olde-magic-shop/` (confirmed by search — the only `CHANGELOG.md` files in the
  repo belong to `.cursor/agents/` and `.claude/agents/`, which track the agent framework, not
  this app). Introducing one is a new convention this chore wasn't scoped to start.
- [x] **README.md** — `apps/ye-olde-magic-shop/README.md` updated with a new `## Linting` section
  between `## Running Tests` and the `## 🤖 AI-Powered Code Generation` section: states what the
  check runs on `tests/**` versus `features/**`/`lib/**` and why, the `pnpm --filter
  @orieken/ye-olde-magic-shop run lint` command, and that only errors fail the run. `docs/features/README.md`
  (the delivered-features index) gets a new row for `magic-shop-playwright-lint`.

### Update if Applicable

- [ ] **API documentation** — N/A. No HTTP or OpenAPI surface; this is tooling configuration plus
  two test/page-object fixes.
- [ ] **Configuration docs** — N/A. `eslint.config.mjs` is self-explanatory tooling config with its
  own inline comment on the `no-skipped-test` invariant (verified against
  `apps/ye-olde-magic-shop/eslint.config.mjs`); no separate configuration guide exists for this app
  to extend.
- [x] **Architecture Decision Record** — No new ADR written. `architecture-notes.md` (to be
  persisted to `docs/features/magic-shop-playwright-lint/architecture-notes.md`) already records
  this feature's structural decisions — adopting ESLint 9 flat config, the `.mjs` extension choice,
  excluding the unparseable snippet file, and no `--max-warnings`/`--quiet` on the lint invocation —
  each with rationale. This repository has no `docs/adr/` directory and no ADR convention anywhere
  in it (confirmed by search, consistent with every prior delivery's own tech-writer report);
  `architecture-notes.md` is the durable record and a separate ADR would only duplicate it.
- [ ] **Getting started / setup guides** — N/A. No new setup steps beyond the existing
  `pnpm install` at the monorepo root, which already installs the new devDependencies.
- [ ] **Migration guides** — N/A. No breaking change; this is additive tooling plus two
  behavior-preserving test/page-object fixes (documented in implementation-notes.md's Key
  Decisions and verified by qa-report.md as strict coverage improvements, not weakenings).

### Code-Level Docs

- [x] Verified against the source: `eslint.config.mjs` already carries a comment on
  `testBlockOnlyRules` stating why those rules are disabled for `features/**`/`lib/**` and that
  `no-skipped-test` is excluded from that off-list on purpose. This matches the project's existing
  doc-comment convention (a comment above the construct, not a docstring block) — no changes
  needed.
- [ ] No new exported function lacks a name that reveals its intent; `eslint.config.mjs` exports
  only the flat-config array, which needs no further naming.

## Acceptance Criteria Documentation Coverage

- [x] What `pnpm --filter @orieken/ye-olde-magic-shop run lint` runs on `tests/**` versus
  `features/**`/`lib/**`, and why the latter turns off `test()`-block-only rules — `## Linting`.
- [x] Warnings stay visible and never fail the run or the CI step — `## Linting`'s last paragraph.
- [x] `no-skipped-test` is never silenced (approval gate 9) — `## Linting`, with a direct
  reference to `.claude/rules/approval-gates.md` gate 9.
- [ ] The 3 real rule violations fixed in source (`prefer-web-first-assertions` ×2,
  `no-networkidle` ×1) are not restated in `README.md` — they are implementation detail covered by
  `implementation-notes.md`'s Key Decisions and `qa-report.md`'s Test Repair Contract review, not
  user-facing documentation a README reader needs.
- [ ] The `Lint ye-olde-magic-shop` CI step is not yet documented anywhere, because it does not
  exist yet — devops-engineer's stage runs after this one. Noted below under Known Issues /
  Follow-ups so it isn't missed.

## Known Issues / Follow-ups

- **CI step not yet added**: `.github/workflows/packages.yml` has no `Lint ye-olde-magic-shop` step
  yet (confirmed via `git diff --stat` showing the workflow file untouched). This is
  devops-engineer's scope, sequenced immediately after this report per the pipeline. Once added,
  no further doc update is needed — `## Linting`'s description already matches the required
  behavior (fail on errors only, never on warnings).
- No `CHANGELOG.md` exists anywhere in this repository today (root or app-level), consistent with
  every prior delivery in `docs/features/`. This chore did not introduce one.

## Files Changed By This Report

- `apps/ye-olde-magic-shop/README.md` — new `## Linting` section documenting the lint command,
  the strict/relaxed rule-set split, and the `no-skipped-test` approval-gate note.
- `docs/features/README.md` — added the `magic-shop-playwright-lint` row to the delivered-features
  index.
```