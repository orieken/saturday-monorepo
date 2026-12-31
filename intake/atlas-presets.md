---
intake: 1
id: atlas-presets
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2026-12-31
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
  paths: [packages/saturday-atlas/**, pnpm-lock.yaml, docs/features/atlas-presets/**]
---

# Map other teams' test frameworks with Saturday Atlas presets

## Request

> Will this work with other people's frameworks and code? Can we add that?

## Spec (pinned)

All of `features/saturday-atlas-presets.md` (sha256 `c518818efc4c604eab7fcf21b18fa3a176c50517d49c3190a00d0f8c8684638e`). If that file's digest differs,
stop: the spec changed after this order was written. Build on `packages/saturday-atlas/` as it is on
main: keep its type-checker scanner, domain rules, page, CLI and CI steps.

Settled: `page-object` does not put `*Steps` classes in the flow layer (the spec's Decisions).

## Summary

Add a layer map so Atlas can place classes from suites that do not extend Saturday's base classes:
`atlas.config.json`, three presets, preset detection, `init`, and an unmapped node kind with no verdicts.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned spec, under Configuration, Starter config, Detection,
      Verdicts and smells, and Page.
- [ ] The `saturday` preset gives exactly today's result: with no config, `fixtures/tangled-suite`
      still gives 18 green, 1 amber, 4 red and the same findings.
- [ ] `fixtures/page-object-suite/` and `fixtures/playwright-fixtures-suite/` each map at least 90% of
      their classes with the detected preset and no config, and each shows its one wrong-direction
      dependency red.
- [ ] `atlas.config.json` is read as data only: globs with `*` and `**`, no regular expressions, no
      absolute or `..` paths, no code execution, no network.
- [ ] Config parsing adds less than 100 ms to the `apps/ye-olde-magic-shop` scan.
- [ ] If a schema library is added, the `pnpm-lock.yaml` diff stays limited to the atlas importer.
