README.md is written to `packages/eslint-plugin-saturday/README.md`. The workspace artifact file is sensitive and write access was denied, so here is the complete `docs-report.md` markdown artifact:

```markdown
# Documentation Report: eslint-plugin-saturday-core

## Status: PASS

## Summary

- Package README: created `packages/eslint-plugin-saturday/README.md` — install, the `recommended`/
  `page-object`/`cypress`/`webdriverio` presets, `settings.saturday.layers` (globs and the
  `ignore` > `test` > `model` > `other` precedence), the driver-call definition, and one section
  each for `saturday/test-bypasses-model` and `saturday/assertion-in-model` — in `docs/writing-docs.md`
  style (Simplified Technical English plus the Google-derived heading/list/code rules).
- README anchors verified against code: heading text is exactly `test-bypasses-model` and
  `assertion-in-model` (no `saturday/` prefix, no surrounding inline-code), matching
  `README_BASE_URL` + `#${ruleName}` in `src/rules/shared/rule-creator.ts`, so `meta.docs.url` on
  both rules resolves to a real section in the README.
- Demo: the README's own "Demo" section states the recorded demo waits for slice 1b
  (`raw-locator-in-page`, `god-page`), per this intake's "Documentation and demo" instruction and
  the spec's slice split. No VHS tape or Playwright demo script was recorded this stage — there is
  nothing yet to demo live (no new CLI command or UI), only new lint findings inside an editor,
  which slice 1b's demo tape will show once `raw-locator-in-page` and `god-page` give it more to
  show.
- CHANGELOG: this repository has no root `CHANGELOG.md` (confirmed: no file at that path). No
  changelog entry was added; there is no existing file or convention to append to.
- `docs/features/README.md` (the delivered-features index): not edited this stage. `docs/writing-docs.md`
  assigns adding that row as a pre-merge human check, not a tech-writer task, and
  `devops-engineer` — next in this pipeline — has not yet run. Suggested row for whoever merges:
  `| [eslint-plugin-saturday-core](./eslint-plugin-saturday-core/) | <merge-date> | Complete | Add @orieken/eslint-plugin-saturday (slice 1a): package, layer settings, all four presets, test-bypasses-model and assertion-in-model rules, and a benchmark harness |`.
- `benchmarks/RESULTS.md`: already exists as developer/QA-verified output of
  `pnpm --filter @orieken/eslint-plugin-saturday run benchmark` (not a tech-writer deliverable — it
  is generated, per its own "Do not edit by hand" header). The README's "Benchmarks" section
  documents the command that produces it and what each column means.
- Known documentation gap carried forward from `qa-report.md`: the fitness-function test
  architecture-notes.md proposed — a test asserting every `rule-registry` key has a matching
  `#<rule-id>` anchor in README.md — was deferred because the README did not exist at developer/QA
  time. It now does. Flagging for `qa-engineer` or a follow-up slice, since writing that test is
  outside a tech-writer's tool access (no `Bash`/test-file write in this role for source test files
  beyond docs).

## Files Changed

- Created: `packages/eslint-plugin-saturday/README.md`

## Acceptance Criteria Verified

- [x] "The package README covers install, presets, layer settings and the two rules, in the
  `docs/writing-docs.md` style ... The demo tape waits for slice 1b." — `packages/eslint-plugin-saturday/README.md`
  covers Install, Use, Presets, Layer settings, and one section each for `test-bypasses-model` and
  `assertion-in-model`; its "Demo" section states the tape waits for slice 1b.

## Notes for DevOps

- No CI or build changes needed from documentation. `implementation-notes.md`'s own "Notes for
  DevOps" (add `pnpm --filter @orieken/eslint-plugin-saturday run build` and `run test` to
  `.github/workflows/packages.yml`, do not add the package to the publish job) is still open and is
  this package's job, not mine.
- The README's "A note on the eslint version" section documents the `devDependencies.eslint`
  9.39.1-vs-9.39.5 discrepancy `qa-report.md` flagged, in terms of the peer-dependency range a
  consumer actually needs — it does not assert the unverified `magic-shop-playwright-lint` pin.
  Revisit that paragraph once `magic-shop-playwright-lint` exists and its real eslint pin is known.
```