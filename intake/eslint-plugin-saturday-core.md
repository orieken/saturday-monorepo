---
intake: 1
id: eslint-plugin-saturday-core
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
depends-on: []
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [packages/eslint-plugin-saturday/**, pnpm-lock.yaml, docs/features/eslint-plugin-saturday-core/**]
---

# Start our own ESLint plugin with the model rules that catch tests driving the browser

## Request

> if we can put the smells in the eslint plugin lets do that

Slice 1a of 4.

## Spec (pinned)

The sections Package, Rules (the two slice 1a rules and the driver-call definition) and Benchmark harness under "Acceptance Criteria: package and model rules (slices 1a and 1b)" of `features/eslint-plugin-saturday.md` (sha256 `89b1631bd22294952601e88cbbc68cd3062e85a75ba2da7b8a3b973cfbeea66c`), plus its Domain Language, Who finds what, Edge Cases, Non-Functional Requirements, Test Approach and Decisions as they apply to this slice. If that file's digest differs, stop: the spec changed after this order was written. Do not build another slice's rules.

## Summary

Add `packages/eslint-plugin-saturday` with its four presets and layer settings, the rules `test-bypasses-model` and `assertion-in-model`, and a benchmark harness that runs ESLint over the Atlas benchmark suites.

## Acceptance Criteria

- [ ] Every slice 1a acceptance criterion in the pinned spec.
- [ ] `benchmarks/RESULTS.md` shows every id mapped to `test-bypasses-model` and `assertion-in-model` as caught, and no unexpected `saturday/*` report on `saturday-structured`.
- [ ] The package README covers install, presets, layer settings and the two rules, in the `docs/writing-docs.md` style (the `document-feature` skill). The demo tape waits for slice 1b.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.

## Documentation and demo

Run the `document-feature` skill in the tech-writer stage.
