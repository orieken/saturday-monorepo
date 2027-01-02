---
feature: "atlas-suite-files"
bounded_context: ""
domain_terms: ["Base class", "Instance export"]
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-suite-files

## A Cypress suite written in JavaScript is mapped the same as an equivalent TypeScript suite

Verifies: Given a .js, .mjs or .cjs file, Atlas MUST map it exactly as it maps a .ts file. Atlas MUST skip .d.ts.

```gherkin
Scenario: A Cypress suite written in JavaScript is mapped the same as an equivalent TypeScript suite
  Given A Cypress suite exists entirely in .js, .mjs and .cjs files
  And An equivalent Cypress suite exists in .ts files
  When Atlas scans both suites
  Then Atlas produces the same map structure for the JavaScript suite as for the TypeScript suite
```

## Declaration files are skipped

Verifies: Given a .js, .mjs or .cjs file, Atlas MUST map it exactly as it maps a .ts file. Atlas MUST skip .d.ts.

```gherkin
Scenario: Declaration files are skipped
  Given A suite contains one or more .d.ts files
  When Atlas scans the suite
  Then Atlas creates no node for any .d.ts file
```

## Cypress artifact directories are skipped, but only directly under cypress/

Verifies: Atlas MUST skip node_modules, dist, build, coverage, cypress/downloads, cypress/videos and cypress/screenshots, as well as the directories it skips today (.git, reports, test-results, playwright-report).

```gherkin
Scenario: Cypress artifact directories are skipped, but only directly under cypress/
  Given A suite has cypress/downloads, cypress/videos and cypress/screenshots directories
  And The same suite has a top-level videos/ directory that is not under cypress/
  When Atlas scans the suite
  Then Atlas skips cypress/downloads, cypress/videos and cypress/screenshots
  And Atlas does not skip the top-level videos/ directory
```

## Files are classified as tests by suffix or by directory, regardless of extension

Verifies: Atlas MUST treat a file as a test when its name ends in .spec, .test, .steps, .cy or .e2e before the extension, or when it is under step_definitions/, features/support/ or cypress/e2e/, regardless of which supported extension it has.

```gherkin
Scenario: Files are classified as tests by suffix or by directory, regardless of extension
  Given test/specs/checkout.e2e.ts exists
  And cypress/e2e/login.cy.js exists
  When Atlas scans the suite
  Then Atlas treats both checkout.e2e.ts and login.cy.js as test nodes
```

## A dependency on an exported page instance resolves to the page's class

Verifies: Given an instance export (export default new LoginPage() or export const loginPage = new LoginPage()), when another file refers to the exported instance, the edge MUST target the instance's class, not disappear.

```gherkin
Scenario: A dependency on an exported page instance resolves to the page's class
  Given ItemPage.ts declares class ItemPage and exports a default instance of it
  And purchase.flow.ts references the default-exported instance's btnAddToCart member
  When Atlas scans the suite
  Then Atlas draws an edge from purchase.flow.ts to ItemPage's class node
```

## A base class extended by two or more same-layer classes gets no node and no finding

Verifies: Given a base class (a class that two or more mapped classes in one layer extend), it MUST get no node and no finding. Each subclass's node detail panel MUST name that base class. A class only one subclass extends MUST still get its own node.

```gherkin
Scenario: A base class extended by two or more same-layer classes gets no node and no finding
  Given wdio-getters' Page class is extended by 5 page-layer classes
  When Atlas scans the suite
  Then Atlas creates no node and reports no finding for Page
  And Each of the 5 page classes' detail panel names Page as the class it extends
```

## A class extended by exactly one subclass keeps its own node

Verifies: Given a base class (a class that two or more mapped classes in one layer extend), it MUST get no node and no finding. Each subclass's node detail panel MUST name that base class. A class only one subclass extends MUST still get its own node.

```gherkin
Scenario: A class extended by exactly one subclass keeps its own node
  Given A class is extended by exactly one mapped subclass
  When Atlas scans the suite
  Then Atlas creates a node for that class as it does for any other class
```

## A class declared in a test file is not a node of its own

Verifies: Given a class declared in a test file, it MUST be part of that file's test node, not a node of its own.

```gherkin
Scenario: A class declared in a test file is not a node of its own
  Given ShopWorldImpl is declared inside features/support/world.ts, a test file
  When Atlas scans the suite
  Then Atlas represents ShopWorldImpl as part of world.ts's test node
  And Atlas creates no separate class node for ShopWorldImpl
```

## A dependency between two test files produces no edge and no finding

Verifies: Given a dependency between two test nodes, Atlas MUST draw no edge and report no finding.

```gherkin
Scenario: A dependency between two test files produces no edge and no finding
  Given hooks.ts references a type declared in world.ts
  And Both hooks.ts and world.ts are test nodes
  When Atlas scans the suite
  Then Atlas draws no edge between hooks.ts and world.ts
  And Atlas reports no finding for this dependency
```

## The wdio-getters benchmark catches its target findings without new false positives

Verifies: benchmarks/wdio-getters MUST catch WD-1, WD-1b and WD-5, and MUST report no unused-page finding except WD-6b.

```gherkin
Scenario: The wdio-getters benchmark catches its target findings without new false positives
  Given The wdio-getters benchmark suite is available
  When Atlas runs its analysis against wdio-getters
  Then Atlas reports findings WD-1, WD-1b and WD-5
  And Atlas reports no unused-page finding other than WD-6b
```

## The saturday-structured benchmark reports no finding

Verifies: benchmarks/saturday-structured MUST report no finding (the SS-FP-1 false positive on world.ts is gone).

```gherkin
Scenario: The saturday-structured benchmark reports no finding
  Given The saturday-structured benchmark suite is available
  When Atlas runs its analysis against saturday-structured
  Then Atlas reports no finding
  And Atlas does not report the SS-FP-1 false positive on world.ts
```

## ye-olde-magic-shop loses only its two World-class red edges

Verifies: apps/ye-olde-magic-shop MUST lose exactly its two World-class red edges (world.ts, hooks.ts); nothing else about its findings MUST change.

```gherkin
Scenario: ye-olde-magic-shop loses only its two World-class red edges
  Given The findings from scanning apps/ye-olde-magic-shop before this change are recorded
  When Atlas scans apps/ye-olde-magic-shop after this change
  Then The two red edges involving world.ts, hooks.ts and the World class no longer appear
  And Every other finding from the prior scan is unchanged
```

## tangled-suite's regression results stay unchanged

Verifies: fixtures/tangled-suite MUST still give 18 green, 1 amber and 4 red edges with the same findings as today (regression check — no locally declared base class there is extended by 2+ same-layer classes, and no class is declared inside a test file).

```gherkin
Scenario: tangled-suite's regression results stay unchanged
  Given fixtures/tangled-suite has no locally declared base class extended by 2+ same-layer classes
  And fixtures/tangled-suite has no class declared inside a test file
  When Atlas scans fixtures/tangled-suite after this change
  Then Atlas reports 18 green, 1 amber and 4 red edges
  And The findings are identical to those reported before this change
```

## The benchmark results file is regenerated in this PR

Verifies: benchmarks/RESULTS.md MUST be regenerated by running pnpm --filter @orieken/saturday-atlas run benchmark in the same PR.

```gherkin
Scenario: The benchmark results file is regenerated in this PR
  Given This change has been implemented
  When The command `pnpm --filter @orieken/saturday-atlas run benchmark` is run
  Then benchmarks/RESULTS.md reflects the regenerated benchmark output, committed in this PR
```

## Changed code meets complexity and coverage budgets

Verifies: Every function touched by this change MUST keep cyclomatic complexity under 7, and changed lines MUST reach at least 85% test coverage.

```gherkin
Scenario: Changed code meets complexity and coverage budgets
  Given This change has been implemented
  When The test suite is run with coverage against the changed files
  Then Every touched function has cyclomatic complexity under 7
  And Changed lines reach at least 85% test coverage
```

## No new runtime dependency leaks outside the atlas package

Verifies: This slice MUST add no new runtime dependency; if one proves unavoidable, the pnpm-lock.yaml diff MUST stay limited to the @orieken/saturday-atlas importer.

```gherkin
Scenario: No new runtime dependency leaks outside the atlas package
  Given This change has been implemented
  When pnpm-lock.yaml is diffed against its pre-change state
  Then No new runtime dependency appears, or if one is unavoidable the diff is limited to the @orieken/saturday-atlas importer
```
