---
feature: "atlas-presets"
bounded_context: "Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8"
domain_terms: ["Site Model", "Layer", "Dependency", "Verdict", "Smell", "Finding", "Atlas", "Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node"]
files_touched: ["packages/saturday-atlas/src/domain/model.ts", "packages/saturday-atlas/src/scan/class-index.ts", "packages/saturday-atlas/src/scan/scanner.ts", "packages/saturday-atlas/src/domain/rules.ts", "packages/saturday-atlas/src/scan/text-smells.ts", "packages/saturday-atlas/src/cli.ts", "packages/saturday-atlas/src/scan/dependencies.ts", "packages/saturday-atlas/src/report/template.ts", "packages/saturday-atlas/src/config/matchers.ts", "packages/saturday-atlas/src/config/presets.ts", "packages/saturday-atlas/src/config/schema.ts", "packages/saturday-atlas/src/config/detect.ts", "packages/saturday-atlas/src/config/layer-map.ts", "packages/saturday-atlas/src/config/init.ts", "packages/saturday-atlas/fixtures/page-object-suite/", "packages/saturday-atlas/fixtures/playwright-fixtures-suite/", "packages/saturday-atlas/tests/scanner.test.ts", "packages/saturday-atlas/tests/cli.test.ts", "packages/saturday-atlas/package.json"]
issue_refs: ["intake/atlas-presets"]
linked_adrs: []
linked_kis: []
---

# Feature Analysis: atlas-presets

## Summary

Saturday Atlas currently places a class into a Layer only by checking whether it extends a known @orieken/saturday-core base class, so a suite built on classic page objects or Playwright fixtures shows nothing but unknown/skipped nodes. This feature adds a Layer map: an optional atlas.config.json (preset + layers rules, read as untrusted data with no regex/absolute-path/code-execution/network access), three shipped Presets (saturday, page-object, playwright-fixtures), preset auto-detection with a printed reason, an init subcommand that writes a starter config, and a new unmapped NodeKind for classes no rule matches — unmapped nodes get no verdict and create no finding. The saturday preset must reproduce today's tangled-suite result exactly, and the two new fixtures must each map at least 90% of their classes with the detected preset and no configuration.

### Acceptance Criteria

- Atlas reads atlas.config.json from the scanned directory when the file exists.
- atlas.config.json accepts preset (one preset name) and layers (a list of layer rules), where a rule MAY assign the test layer.
- Atlas applies layers rules first, then the preset's own rules, then the default test-path classification; the first matching rule wins.
  - Example: A class matches both a layers rule and a preset rule: the layers rule wins and the detail panel names it.
- Given atlas.config.json with an unknown key, layer, or preset name, scan MUST exit 2 and name the offending field.
- name and path matchers MUST be globs using only * and **, with no regular expression syntax accepted.
- Given a path matcher that is absolute or contains .., scan MUST exit 2.
- The CLI accepts --preset <name>, which overrides the preset named in atlas.config.json.
- saturday-atlas init <dir> writes atlas.config.json with the detected preset and one example layers rule, including a _comment string the schema accepts.
- Given an existing atlas.config.json, init MUST exit 2 and leave the file byte-for-byte unchanged.
- With no config file and no --preset flag, Atlas chooses a preset in this order: saturday when any class extends a Saturday base class; else playwright-fixtures when any file calls test.extend; else page-object when any class name ends in Page; else saturday.
  - Example: preset: page-object (12 classes named *Page)
  - Example: preset: saturday (default)
- Atlas prints the chosen preset and its reason on one line, and shows the preset name in the report's page header.
- Atlas judges every dependency between two mapped nodes with the existing Atlas-spec direction rules, regardless of which preset is active.
- An edge touching an unmapped node MUST receive no verdict and MUST NOT produce a finding.
- Each smell keeps the layers defined in the Atlas spec, except raw-locator-in-page and assertion-in-model, which also apply to the partial layer.
- test-bypasses-model fires only when the layer map has placed at least one site, flow, or page class.
- The report shows unmapped nodes in a "No layer" column at the right of the existing layer columns.
- Atlas adds one info finding, unmapped-classes, carrying the unmapped count and the first 8 unmapped class names.
- The node detail panel shows which rule placed a node in its layer.
- With no config, the saturday preset MUST reproduce today's exact result on fixtures/tangled-suite: 18 green, 1 amber, 4 red edges, and the same findings as before this feature.
- With no config, fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/ MUST each map at least 90% of their classes using the detected preset, and each MUST show its one wrong-direction dependency as red.
- atlas.config.json parsing MUST treat the file as data only: glob matchers limited to * and **, no regular expressions, no absolute or .. paths, no code execution, and no network access.
- Config parsing MUST add less than 100 ms to a scan of apps/ye-olde-magic-shop.
- If a schema-validation dependency is added for atlas.config.json, the pnpm-lock.yaml diff MUST stay limited to the saturday-atlas importer.

### Non-Functional Requirements

- **performance**: Config loading, preset detection and layer-map resolution must not materially slow a scan. (scan duration added by atlas.config.json parsing and layer-map resolution, measured against apps/ye-olde-magic-shop 100ms)
- **security**: atlas.config.json crosses a trust boundary (it comes from the scanned repository, not from Atlas itself) and MUST be read as inert data: glob matching limited to * and **, no regex engine, no absolute or .. path segments accepted, no eval/require of its content, and no network calls during config loading.

## Proposed Fitness Functions

- **saturday preset is byte-for-byte equivalent to pre-feature behavior on fixtures/tangled-suite (18 green, 1 amber, 4 red, same findings).**
  - **Verification**: vitest: tests/scanner.test.ts regression assertions, run with no atlas.config.json present.
  - **Owner**: qa-engineer
- **atlas.config.json rejects absolute paths, .. segments, regex metacharacters, and unknown keys/layers/presets with exit code 2 naming the field.**
  - **Verification**: vitest: new config-schema unit tests plus tests/cli.test.ts exit-code assertions.
  - **Owner**: qa-engineer
- **page-object-suite and playwright-fixtures-suite fixtures each map >=90% of classes with the detected preset and no config, and each surfaces its one wrong-direction edge as red.**
  - **Verification**: vitest: fixture-backed tests computing mapped/unmapped ratio and the edge verdict.
  - **Owner**: qa-engineer
- **An edge touching an unmapped node never receives a verdict and never produces a finding.**
  - **Verification**: vitest: unit test on buildEdges with a mixed mapped/unmapped node set.
  - **Owner**: developer
- **Config parsing adds under 100ms to a scan of apps/ye-olde-magic-shop.**
  - **Verification**: vitest: timing assertion comparing scan duration with and without atlas.config.json present.
  - **Owner**: qa-engineer
- **pnpm-lock.yaml diff stays scoped to the saturday-atlas importer if a schema-validation dependency is introduced.**
  - **Verification**: Manual diff review during code review — no scripted check exists for this today.
  - **Owner**: code-reviewer

## Out of Scope

- Languages other than TypeScript and JavaScript.
- A Screenplay preset (tasks, interactions, questions) — needs layers outside the six existing ranks; a later slice.
- Cypress, WebdriverIO and Selenium presets — a team can write its own layers list for these instead.
- Layers inferred from runtime behavior.

## Technical Breakdown

None

### Bounded Context

- **Owning Context**: Saturday Atlas (Site Model Graph) — DOMAIN_DICTIONARY.md section 8
- **Context Crossings**: @orieken/saturday-core base-class names (BASE_CLASS_KIND) — referenced by name only via the saturday preset; saturday-core itself is unchanged., atlas-ci's CI step, which runs the existing saturday-atlas CLI and its exit codes unchanged.

### Domain Events (Event Storming Lite)

- **Commands**: Scan a directory for its site model, Write a starter atlas.config.json (init)
- **Events Produced**: Atlas generated (nodes, edges, findings), Starter config written, Preset detected (with reason)
- **Owning Aggregates**: ClassIndex, LayerMap
- **Read Models / Projections**: Atlas (meta/nodes/edges/findings), atlas.config.json

### Affected Components

- `packages/saturday-atlas/src/domain/model.ts` — Add 'unmapped' to NodeKind. LAYER_RANK must NOT gain an 'unmapped' entry — rules.ts relies on that absence to detect and drop unranked edges.
- `packages/saturday-atlas/src/scan/class-index.ts` — kindOf()/addModelNode() currently decide a class's layer from a hardcoded BASE_CLASS_KIND/CORE_CLASS_KIND lookup and silently skip unmatched classes. Must become LayerMap-driven and must add every declared class as a node, using kind 'unmapped' instead of skipping.
- `packages/saturday-atlas/src/scan/scanner.ts` — buildAtlas()/scanDirectory() must load atlas.config.json, resolve the preset (file preset -> --preset flag -> auto-detection), build the LayerMap, pass it into ClassIndex, and surface the one-line preset/reason string for the report header.
- `packages/saturday-atlas/src/domain/rules.ts` — judgeDirection()/buildEdges() index LAYER_RANK by NodeKind; an unmapped node has no rank entry and must be excluded from verdict/finding production rather than compared.
- `packages/saturday-atlas/src/scan/text-smells.ts` — rawLocatorFindings() and assertionFindings() must extend their page-only layer check to include partial; testBypassFindings() must only fire when the layer map placed at least one site/flow/page class.
- `packages/saturday-atlas/src/cli.ts` — Needs a new 'init <dir>' subcommand (exit 2 and unchanged file if atlas.config.json already exists) and a --preset flag, plus exit 2 with the field name on any config/schema/glob validation error — following the existing exit-2 pattern used for bad --fail-on.
- `packages/saturday-atlas/src/scan/dependencies.ts` — walk()/callNamed() must be reused to detect test.extend({...}) fixture declarations for the playwright-fixtures preset; classEdges()/testEdges() must keep emitting edges that touch unmapped nodes (rules.ts decides to drop them, not here).
- `packages/saturday-atlas/src/report/template.ts` — renderHeader (~L310-325) must show the preset name and detection reason; COLUMNS (~L120-127) needs a 'No layer' column for unmapped nodes; renderNode's detail panel (~L370-382) must show which rule placed a node.
- `packages/saturday-atlas/src/config/matchers.ts` — New file: a hand-rolled glob matcher supporting only * and **, rejecting absolute paths, .. segments, and regex metacharacters — the core of the untrusted-input trust boundary.
- `packages/saturday-atlas/src/config/presets.ts` — New file: the three shipped presets (saturday, page-object, playwright-fixtures) as ordered layer-rule lists, per the spec's preset table.
- `packages/saturday-atlas/src/config/schema.ts` — New file: parses and validates atlas.config.json (unknown key/layer/preset -> a typed error naming the field); validates layers rule matchers using matchers.ts.
- `packages/saturday-atlas/src/config/detect.ts` — New file: preset auto-detection in the specified order (saturday > playwright-fixtures > page-object > saturday default), producing the printed one-line reason.
- `packages/saturday-atlas/src/config/layer-map.ts` — New file: the LayerMap itself — resolves a declared class (and a playwright-fixtures test.extend fixture) to a NodeKind or 'unmapped', applying layers rules then preset rules then default test paths, first match wins; records which rule placed each node.
- `packages/saturday-atlas/src/config/init.ts` — New file: writes the starter atlas.config.json (detected preset, one example layers rule, _comment field) and the existing-file exit-2 guard.
- `packages/saturday-atlas/fixtures/page-object-suite/` — New fixture: classic page-object suite (name '*Page'/'*Actions'/'*Flow', path '**/pages/**' etc.) with one wrong-direction dependency, for the 90%-mapped and detection acceptance criteria.
- `packages/saturday-atlas/fixtures/playwright-fixtures-suite/` — New fixture: a suite using test.extend fixtures, with one wrong-direction dependency, for the same acceptance criteria under the playwright-fixtures preset.
- `packages/saturday-atlas/tests/scanner.test.ts` — Existing tangled-suite regression assertions are the exact baseline the saturday preset must keep reproducing; extend or add alongside it rather than replacing its assertions.
- `packages/saturday-atlas/tests/cli.test.ts` — Add init-subcommand and --preset-flag coverage alongside the existing exit-code tests.
- `packages/saturday-atlas/package.json` — Only touched if a schema-validation dependency is actually added; current dependency set is 'typescript' only, which bounds how a pnpm-lock.yaml diff could be scoped.

### Data Model Changes

- No database or persisted data store is involved. The only new on-disk artifact is atlas.config.json, a repository file the init command writes and scan reads — not a schema migration. (**none** phase)

### API Changes

None

### New Dependencies

None

## Task List

None

### Developer Tasks

1. Add 'unmapped' to NodeKind in src/domain/model.ts; do not add it to LAYER_RANK.
2. Create src/config/matchers.ts: a glob matcher for * and ** only, rejecting absolute paths, .. segments, and any other regex metacharacter.
3. Create src/config/presets.ts: the saturday, page-object and playwright-fixtures presets as ordered layer-rule lists per the spec's preset table.
4. Create src/config/schema.ts: parse and validate atlas.config.json, throwing a typed error naming the field on an unknown key, layer, preset, or invalid matcher.
5. Create src/config/detect.ts: preset auto-detection in order saturday > playwright-fixtures > page-object > saturday default, producing the printed one-line reason string.
6. Create src/config/layer-map.ts: LayerMap resolving a class (or test.extend fixture) to a NodeKind or 'unmapped', applying layers rules then preset rules then default test paths, first match wins, recording which rule placed each node.
7. Create src/config/init.ts: write the starter atlas.config.json (detected preset, one example layers rule, _comment); exit-2 guard when the file already exists, leaving it unchanged.
8. Modify src/scan/class-index.ts: replace the hardcoded kindOf/addModelNode lookup with the injected LayerMap; addModelNode must add every declared class as a node, using 'unmapped' instead of skipping.
9. Modify src/scan/dependencies.ts: reuse walk/callNamed to detect test.extend({...}) fixture declarations for playwright-fixtures; keep classEdges/testEdges emitting edges that touch unmapped nodes.
10. Modify src/domain/rules.ts: judgeDirection/buildEdges must drop any edge touching an unmapped node before producing a verdict or finding.
11. Modify src/scan/text-smells.ts: add the partial layer to rawLocatorFindings and assertionFindings; gate testBypassFindings on the LayerMap having placed at least one site/flow/page class.
12. Modify src/scan/scanner.ts: load atlas.config.json when present, resolve preset (file -> --preset -> detection), build the LayerMap, pass it into ClassIndex, and surface the preset/reason string in Atlas.meta.
13. Modify src/cli.ts: add the 'init <dir>' subcommand and '--preset <name>' flag; exit 2 with the offending field name on any config/schema/glob validation error.
14. Modify src/report/template.ts: show the preset name and detection reason in renderHeader; add a 'No layer' column to COLUMNS for unmapped nodes; show which rule placed a node in renderNode's detail panel.
15. Add fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/, each with one wrong-direction dependency.
16. Only if a schema-validation dependency is actually added: update packages/saturday-atlas/package.json and confirm the resulting pnpm-lock.yaml diff stays scoped to the saturday-atlas importer.

### QA Tasks

1. Add unit tests for preset detection order, layer-rule evaluation order (layers > preset > default test paths, first match wins), each matcher (extends/path/name), and config/schema error cases (unknown key/layer/preset, exit 2 naming the field).
2. Add unit tests for glob rejection: absolute path, '..' segment, and regex metacharacters in name/path matchers.
3. Add fixture-backed tests for fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/ asserting >=90% of classes map with the detected preset and no config, and that each fixture's one wrong-direction dependency shows red.
4. Extend tests/scanner.test.ts (or add a sibling test) asserting fixtures/tangled-suite with no config still gives 18 green, 1 amber, 4 red and the same findings under the saturday preset.
5. Extend tests/cli.test.ts for the 'init <dir>' subcommand (writes starter config; exit 2 and unchanged file when one already exists) and the '--preset' override.
6. Add a timing test asserting config parsing adds under 100ms to a scan of apps/ye-olde-magic-shop.
7. Add a unit test on buildEdges proving an edge touching an unmapped node gets no verdict and produces no finding.
8. Add a test asserting the unmapped-classes info finding reports the correct count and the first 8 names.

### Tech Writer Tasks

1. Document atlas.config.json (preset, layers, matchers, evaluation order) and the init command in packages/saturday-atlas/README.md.
2. Document the three shipped presets, their default rules, and the preset auto-detection order.

### DevOps Tasks

1. No CI pipeline change required — atlas-ci's existing step runs the same saturday-atlas CLI and exit codes unchanged. Only verify, if a schema-validation dependency was added, that the pnpm-lock.yaml diff stays scoped to the saturday-atlas importer.

## Edge Cases and Risks

- A class matches both a layers rule and a preset rule.: The first rule in evaluation order wins (layers rules in file order, then preset rules); the node detail panel names which rule placed it.
- A layers rule's glob matches nothing in the scanned suite.: Warn once per rule to stderr; the scan still completes normally.
- A suite mixes Saturday base classes and plain page objects.: Auto-detection selects 'saturday' (it is first in detection order); a layers list in atlas.config.json covers the remaining classes.
- atlas.config.json's path matcher is absolute or contains '..'.: Exit 2 before any scanning begins, naming the offending field.
- A layers rule's name or path pattern contains a regex metacharacter such as '[', '(' or '\\'.: Exit 2 at config-load time, naming the field — only * and ** glob syntax is accepted.
- init is run against a directory that already has atlas.config.json.: Exit 2 and leave the existing file byte-for-byte unchanged.
- A class is mapped to a layer that nothing else in the suite reaches.: Treated identically to any other mapped node — the existing unused-page and cycle rules still apply unchanged.

## Definition of Done

- Every acceptance criterion listed above passes under automated tests.
- fixtures/tangled-suite regression assertions are unchanged (18 green, 1 amber, 4 red, same findings) under the saturday preset with no config.
- fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/ each map at least 90% of their classes with the detected preset and no config, and each shows its one wrong-direction dependency as red.
- Config parsing adds less than 100ms to a scan of apps/ye-olde-magic-shop.
- atlas.config.json parsing rejects regex syntax, absolute paths, and '..' paths, and performs no code execution or network access.
- code-reviewer and security-reviewer (trust-boundary review of untrusted config parsing) have both approved.
- If a schema-validation dependency was added, the pnpm-lock.yaml diff is scoped to the saturday-atlas importer only.
- packages/saturday-atlas/README.md documents atlas.config.json, the three presets, and the init command.
