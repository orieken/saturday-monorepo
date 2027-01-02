---
type: feature
status: ready
created: 2026-12-30
requested-by: oscar
depends-on: [saturday-atlas]
---

# Map other teams' test frameworks with Saturday Atlas (framework presets)

## Request

> Will this work with other people's frameworks and code? Can we add that?

## Summary

Saturday Atlas finds layers by Saturday's base class names. A suite that uses classic page objects or
Playwright fixtures shows only unknown nodes. This feature adds a layer map: a team tells Atlas which
of its own classes, folders or file names belong to which layer. Atlas ships presets for the common
shapes, so most teams need no configuration. The direction rules, colours and smells do not change.

## Domain Language

| Term | Meaning |
|---|---|
| Layer map | The rules that assign a class to a layer. |
| Preset | A named layer map that ships with Atlas: `saturday`, `page-object`, `playwright-fixtures`. |
| Layer rule | One entry of a layer map: a matcher and the layer it assigns. |
| Matcher | `extends` (a base class name), `path` (a glob) or `name` (a class-name glob). |
| Unmapped node | A class that no layer rule matches. Node kind `unmapped`. |

Layers keep the ranks of the Atlas spec: test 6, site 5, flow 4, page 3, partial 2, element and filter 1.

## Presets

| Preset | Site | Flow | Page | Partial | Element | Filter | Test |
|---|---|---|---|---|---|---|---|
| `saturday` | extends `BaseSite` | extends `BaseFlow` | extends `BasePage` | extends `BasePartial` | extends `BaseElement` | extends `BaseFilter` | default test paths |
| `page-object` | none | name `*Actions`, `*Flow` | name `*Page`, path `**/pages/**` | name `*Component`, `*Section`, path `**/components/**` | none | none | default test paths |
| `playwright-fixtures` | each fixture object that `test.extend` declares, named after its variable | name `*Flow`, `*Actions` | name `*Page`, path `**/pages/**` | name `*Component` | none | none | default test paths |

The `saturday` preset MUST give exactly today's result.

## Acceptance Criteria

### Configuration

- [ ] Read `atlas.config.json` from the scanned directory when it exists.
- [ ] Accept `preset` (one preset name) and `layers` (a list of layer rules). A rule MAY assign `test`.
- [ ] Apply the rules in `layers` first, then the preset's rules, then the default test paths. The first matching rule wins.
- [ ] Given a config with an unknown key, layer or preset, when the user runs `scan`, then exit 2 and name the field.
- [ ] `name` and `path` MUST be globs with `*` and `**` only, with no regular expressions. Given a `path` that is absolute or holds `..`, exit 2.
- [ ] Accept `--preset <name>`. The flag overrides the file's `preset`.

### Starter config

- [ ] Add `saturday-atlas init <dir>`. It writes `atlas.config.json` with the detected preset and one example rule under `layers`, with a `_comment` string that the schema allows.
- [ ] Given an existing `atlas.config.json`, when the user runs `init`, then exit 2 and leave the file as it was.

### Detection

- [ ] With no config file and no flag, choose a preset in this order: `saturday` when a class extends a Saturday base class; `playwright-fixtures` when a file calls `test.extend`; `page-object` when a class name ends in `Page`; else `saturday`.
- [ ] Print the choice and the reason on one line, for example `preset: page-object (12 classes named *Page)` or `preset: saturday (default)`.
- [ ] Show the preset name in the page header.

### Verdicts and smells

- [ ] Judge every dependency between mapped nodes with the Atlas spec's rules, whatever the preset.
- [ ] Edges to or from an `unmapped` node MUST get no verdict and MUST NOT create a finding.
- [ ] Keep each smell's layers as in the Atlas spec, and add the partial layer to `raw-locator-in-page` and `assertion-in-model`.
- [ ] Apply `test-bypasses-model` only when the layer map places at least one site, flow or page class.

### Page

- [ ] Show unmapped nodes in a "No layer" column at the right.
- [ ] Add one info finding, `unmapped-classes`, with the count and the first 8 names.
- [ ] Show which rule placed a node in the node detail panel.

## Edge Cases

- A class matches two rules: the first rule wins, and the detail panel names it.
- A glob matches nothing: warn once, do not fail.
- A suite mixes Saturday and page objects: detection picks `saturday`; a `layers` list covers the rest.

## Non-Functional Requirements

- Config parsing MUST add less than 100 ms when the tool scans `apps/ye-olde-magic-shop` in CI.
- With no config, `fixtures/tangled-suite` MUST still give 18 green, 1 amber, 4 red and the same findings.

## Out of Scope

- Languages other than TypeScript and JavaScript.
- A Screenplay preset (tasks, interactions, questions). It needs layers outside the six ranks, so it is a later slice.
- Cypress, WebdriverIO and Selenium presets. A team can write a `layers` list for them.
- Layers inferred from runtime behaviour.

## Hypothesis and Target Metric

We believe a team that does not use Saturday can get a useful map with no setup. We will know when
the two new fixtures map at least 90% of their classes with the detected preset and no config.

## Trust Boundaries

`atlas.config.json` comes from the scanned repository and is untrusted. Atlas reads it as data only:
no globs that leave the scanned directory, no regular expressions, no code execution, no network.

## Test Approach

- Unit: preset detection order, rule order, schema errors, each matcher, glob path rejection.
- Fixtures: `fixtures/page-object-suite/` and `fixtures/playwright-fixtures-suite/`, each with one wrong-direction dependency that MUST show red.
- The tangled fixture regression check from the NFRs.

## Infrastructure and Deploy Notes

No env vars and no migrations. Validate the config by hand or with a small dependency. If a schema
library is added, check that the `pnpm-lock.yaml` diff stays limited to the atlas importer.

## Decisions

- `page-object` does not place `*Steps` classes in the flow layer. In most page-object suites they are
  Cucumber step definitions, which the default test paths already cover. A team whose `*Steps` classes
  are flows adds one `layers` rule. (Recommended default, 2026-12-31; confirm or change before the order runs.)
