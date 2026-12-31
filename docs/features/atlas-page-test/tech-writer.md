README is updated. Now producing the final `docs-report.md` artifact.

# Documentation Report: atlas-page-test

## Status: PASS

## Summary

Documented the new `test:page` Playwright suite in `packages/saturday-atlas/README.md`. No other
documentation surface in this repository describes Saturday Atlas's test commands, so the README
was the only update this feature's scope required. No new public API, config option, migration, or
architecture decision was introduced — this slice added a test, not new behavior — so no ADR,
API doc, or migration guide applies.

## Documentation Updated

- **`packages/saturday-atlas/README.md`** — Added a "Testing the generated page" section
  documenting:
  - The two test commands and what each covers: `test` (Vitest, scanner/renderer source) vs.
    `test:page` (Playwright, the real rendered HTML page).
  - The `pnpm exec playwright install chromium` prerequisite for `test:page`.
  - What `test:page` checks: node/edge rendering per layer, edge colour and animation per verdict,
    reduced-motion handling, click-to-dim, finding selection, the "Problems only" filter,
    `<script>`-text escaping, and zero network requests when the page is opened from a `file://`
    URL.
  - That `playwright.config.ts` scopes to `tests/**/*.spec.ts`, so `test` and `test:page` never
    pick up each other's files.

## Documentation Checklist Results

| Item | Applicable | Action |
|---|---|---|
| CHANGELOG.md | No | No `CHANGELOG.md` exists for this package or at the repo root (the monorepo uses `.changeset/`, and no changeset convention is established for `saturday-atlas`); not introduced here, out of this feature's path scope. |
| README.md | Yes | Updated — see above. |
| API documentation | No | No new or changed API surface; `renderAtlasPage`/`scanDirectory` signatures are unchanged. |
| Configuration docs | No | No new env vars or config options. `playwright.config.ts` is test infrastructure, not user-facing config. |
| Architecture Decision Record | No | No decision here rises to ADR weight — the test's structural choices (bundled Chromium, no `webServer`, scoped `testMatch`) are implementation detail already recorded in `implementation-notes.md` and `architecture-notes.md`. |
| Getting started / setup guides | Yes | Covered by the README's new `playwright install chromium` prerequisite line; no separate setup guide exists for this package. |
| Migration guides | No | No breaking change, no schema or data change. |
| Module-level docstrings | No | `tests/page.spec.ts` is a test file; inline comments already explain non-obvious assertions (e.g. the `isStructuralOnly()` filter) per `implementation-notes.md`. |
| Function/method docstrings | No | No new exported function. `buildSyntheticNode`/`buildSyntheticEdge`/`buildSyntheticFinding` and `tsFilesUnder`/`fixtureSourceLines`/`isStructuralOnly` are test-local helpers, not public API. |
| Type hints / JSDoc | No | No new exported types. |

## Verified Against Code

- Confirmed `package.json` carries the `test:page` script (`"test:page": "playwright test"`) and
  the `@playwright/test` devDependency before documenting it.
- Confirmed `playwright.config.ts` has no `webServer`/`baseURL` block and scopes to
  `tests/**/*.spec.ts`, matching the README's claim that the two test commands never collide.
- Cross-checked the README's list of what `test:page` covers against `qa-report.md`'s
  13/13 acceptance-criteria-covered result and against the actual assertions in
  `tests/page.spec.ts` — no documented behavior exceeds what QA verified ran and passed.

## Measured Values Cited

- Synthetic 200-node atlas HTML size: 169,507 bytes, against the 1,048,576-byte (1 MiB) budget
  from the spec — not repeated in the README, since the README documents the test commands, not
  budget numbers; this measurement belongs to `qa-report.md` and the delivery summary.

## Manual Steps Required

None — `pnpm exec playwright install chromium` is documented as a one-time local prerequisite, not
a step the user must perform in response to this change (it is already required for anyone running
`test:page` for the first time).

## Known Issues / Follow-ups

None. CI wiring of `test:page` (`atlas-ci`) is explicitly out of scope for this feature and is not
referenced as if it already exists.