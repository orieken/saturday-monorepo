---
intake: 1
id: eslint-plugin-saturday-hygiene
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
depends-on: [eslint-plugin-saturday-locators]
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/eslint-plugin-saturday/**, docs/features/eslint-plugin-saturday-hygiene/**]
---

# Catch brittle XPath, swallowed failures, hard-coded passwords and other test hygiene smells

## Request

> if we can put the smells in the eslint plugin lets do that

Slice 2 of 4.

## Spec (pinned)

The sections "Acceptance Criteria: hygiene rules (slice 2)" of `features/eslint-plugin-saturday.md` (sha256 `89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c`), plus its Domain Language, Who finds what, Edge Cases, Non-Functional Requirements, Test Approach and Decisions as they apply to this slice. If that file's digest differs, stop: the spec changed after this order was written. Do not build another slice's rules.

## Summary

Add seven rules to `@orieken/eslint-plugin-saturday`: `brittle-selector`, `swallowed-failure`, `hardcoded-credentials`, `app-action`, `test-order-dependency`, `site-file-names` and `structural-locator-in-model`.

## Acceptance Criteria

- [ ] Every slice 2 acceptance criterion in the pinned spec.
- [ ] The harness shows every slice 2 id as caught (UN-5, UN-7, UN-8, AG-8, CY-9, UN-9), and no unexpected `saturday/*` report on `saturday-structured`.
- [ ] `hardcoded-credentials` never prints a matched value; a test proves it.
- [ ] The README gets one section per new rule (the `document-feature` skill).
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.

## Documentation and demo

Run the `document-feature` skill in the tech-writer stage.
