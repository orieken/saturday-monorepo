---
intake: 1
id: eslint-plugin-saturday-locators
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
depends-on: [eslint-plugin-saturday-core]
budget:
  max-attempts: 2
  max-usd: 30
  max-hours: 3
scope:
  paths: [packages/eslint-plugin-saturday/**, docs/features/eslint-plugin-saturday-locators/**]
---

# Flag locators built inside page methods and oversized pages in the ESLint plugin

## Request

> if we can put the smells in the eslint plugin lets do that

Slice 1b of 4.

## Spec (pinned)

The sections the slice 1b rules under "Acceptance Criteria: package and model rules (slices 1a and 1b)", the Benchmark harness criteria, and Documentation and demo of `features/eslint-plugin-saturday.md` (sha256 `89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c`), plus its Domain Language, Who finds what, Edge Cases, Non-Functional Requirements, Test Approach and Decisions as they apply to this slice. If that file's digest differs, stop: the spec changed after this order was written. Do not build another slice's rules.

## Summary

Add `raw-locator-in-page` and `god-page` to `@orieken/eslint-plugin-saturday`, and its first demo tape.

## Acceptance Criteria

- [ ] Every slice 1b acceptance criterion in the pinned spec.
- [ ] The harness shows every id mapped to `raw-locator-in-page` and `god-page` as caught, and no unexpected `saturday/*` report on `saturday-structured`.
- [ ] `demo/lint.tape` passes `vhs validate` when VHS is installed; GIFs are not committed (the `document-feature` skill).
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.

## Documentation and demo

Run the `document-feature` skill in the tech-writer stage.
