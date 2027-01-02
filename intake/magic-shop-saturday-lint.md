---
intake: 1
id: magic-shop-saturday-lint
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2027-01-02
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: [eslint-plugin-saturday-hygiene, magic-shop-playwright-lint]
budget:
  max-attempts: 2
  max-usd: 30
  max-hours: 3
scope:
  paths: [apps/ye-olde-magic-shop/**, GOLDEN.md, pnpm-lock.yaml, docs/features/magic-shop-saturday-lint/**]
---

# Stop new golden-rule regressions in the magic shop with the Saturday ESLint plugin

## Request

> if we can put the smells in the eslint plugin lets do that

Slice 3 of 4. Replaces `golden-lint-and-exemplars`.

## Spec (pinned)

The sections "Acceptance Criteria: the magic shop (slice 3)" of `features/eslint-plugin-saturday.md` (sha256 `89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c`), plus its Domain Language, Who finds what, Edge Cases, Non-Functional Requirements, Test Approach and Decisions as they apply to this slice. If that file's digest differs, stop: the spec changed after this order was written. Do not build another slice's rules.

## Summary

Turn on `@orieken/eslint-plugin-saturday` in `apps/ye-olde-magic-shop` at `error`, record today's violations as ESLint bulk suppressions, and name the exemplar files in `GOLDEN.md`.

## Acceptance Criteria

- [ ] Every slice 3 acceptance criterion in the pinned spec.
- [ ] `pnpm --filter @orieken/ye-olde-magic-shop lint` passes on the PR, and fails when a new `page.locator(` is added to a step file (shown in the QA report).
- [ ] Do not edit `intake/golden-lint-and-exemplars.md`: a person retires it after merge.
- [ ] `apps/ye-olde-magic-shop/demo/saturday-lint.tape` passes `vhs validate` when VHS is installed; GIFs are not committed (the `document-feature` skill).
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.

## Documentation and demo

Run the `document-feature` skill in the tech-writer stage.
