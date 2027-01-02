---
feature: "atlas-type-resolver"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency", "Edge", "Verdict", "Smell", "Finding", "Atlas"]
files_touched: []
issue_refs: ["atlas-type-resolver"]
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-type-resolver

## A same-named class in another file never attracts a reference meant for the local one

Verifies: Resolve two classes that share a name in different files so each reference links to the class its own file imports, not to the other file's class of the same name.

```gherkin
Scenario: A same-named class in another file never attracts a reference meant for the local one
  Given Two different files each declare a class with the same name
  And Each file imports only the same-named class it declares itself
  When Saturday Atlas scans the suite containing both files
  Then Each reference's edge targets the class declared in the file that made the reference
  And Neither reference's edge targets the other file's same-named class
```

## A reference to an aliased import resolves to the class behind the alias

Verifies: Resolve an aliased import to the class it aliases.

```gherkin
Scenario: A reference to an aliased import resolves to the class behind the alias
  Given A file imports `CartPage` under the alias `Cart`
  When Saturday Atlas scans a reference to `Cart` in that file
  Then The edge produced for that reference targets `CartPage`
```

## A class reached through a barrel resolves to the file that declares it, not the barrel

Verifies: Resolve a class re-exported through an index.ts barrel to the file that declares it.

```gherkin
Scenario: A class reached through a barrel resolves to the file that declares it, not the barrel
  Given A barrel `index.ts` re-exports `CartPage` from `cart.page.ts`
  And Another file imports `CartPage` from the barrel
  When Saturday Atlas scans a reference to that barrel-imported `CartPage`
  Then The edge produced for that reference targets `CartPage` in `cart.page.ts`, not the barrel file
```

## A flow's getPage call by registered name resolves to the page registered under that name

Verifies: Resolve a flow's `getPage('cartPage')` call to the page the site registers under that name.

```gherkin
Scenario: A flow's getPage call by registered name resolves to the page registered under that name
  Given The site registers `CartPage` under the name `cartPage`
  And A flow calls `getPage('cartPage')`
  When Saturday Atlas scans that flow
  Then The edge produced for that call targets `CartPage`
```

## A dependency from a higher layer to a lower layer is judged good

Verifies: Judge a dependency from a higher layer to a lower layer as verdict `good`.

```gherkin
Scenario: A dependency from a higher layer to a lower layer is judged good
  Given A class in a higher layer depends on a class in a lower layer, for example a Flow depending on a Page
  When Saturday Atlas scans the suite
  Then That dependency's edge carries verdict `good`
```

## A flow depending on another flow is judged good

Verifies: Judge a flow that depends on another flow as verdict `good`.

```gherkin
Scenario: A flow depending on another flow is judged good
  Given A Flow class depends on another Flow class
  When Saturday Atlas scans the suite
  Then That dependency's edge carries verdict `good`
```

## A page depending on another page is judged sideways

Verifies: Judge a page that depends on another page as verdict `sideways`.

```gherkin
Scenario: A page depending on another page is judged sideways
  Given A Page class depends on another Page class
  When Saturday Atlas scans the suite
  Then That dependency's edge carries verdict `sideways`
```

## A same-layer dependency outside the Flow layer is judged sideways

Verifies: Judge a dependency between two classes in one layer other than Flow as verdict `sideways`.

```gherkin
Scenario: A same-layer dependency outside the Flow layer is judged sideways
  Given Two classes in the same layer other than Flow depend on each other, for example two Partials
  When Saturday Atlas scans the suite
  Then That dependency's edge carries verdict `sideways`
```

## A dependency from a lower layer to a higher layer is judged wrong

Verifies: Judge a dependency from a lower layer to a higher layer as verdict `wrong`.

```gherkin
Scenario: A dependency from a lower layer to a higher layer is judged wrong
  Given A class in a lower layer depends on a class in a higher layer, for example a Page depending on a Flow
  When Saturday Atlas scans the suite
  Then That dependency's edge carries verdict `wrong`
```

## A page's BaseSite-typed constructor parameter produces no dependency edge

Verifies: Report no edge for a page's `BaseSite`-typed constructor parameter, and report `wrong` for a page's reference to a concrete site class.

```gherkin
Scenario: A page's BaseSite-typed constructor parameter produces no dependency edge
  Given A page class declares a constructor parameter typed as the base class `BaseSite`
  When Saturday Atlas scans the suite containing that page
  Then No edge is produced from that page to `BaseSite`
```

## A page referencing a concrete site class directly produces a wrong-verdict edge

Verifies: Report no edge for a page's `BaseSite`-typed constructor parameter, and report `wrong` for a page's reference to a concrete site class.

```gherkin
Scenario: A page referencing a concrete site class directly produces a wrong-verdict edge
  Given A page class references a concrete site class directly, rather than through the `BaseSite` abstraction
  When Saturday Atlas scans the suite containing that page
  Then An edge from that page to the concrete site class is produced with verdict `wrong`
```

## Every smell in the smell table reports a Finding carrying its id, severity, file and line

Verifies: Report a Finding with that smell's id, severity, file and line for every smell in the smell table, and add a `god-page` case to fixtures/tangled-suite so every smell has a fixture case.

```gherkin
Scenario: Every smell in the smell table reports a Finding carrying its id, severity, file and line
  Given The suite's fixtures contain one case for each smell in the smell table
  When Saturday Atlas scans those fixtures
  Then Each smell's fixture case produces a Finding whose id matches that smell
  And Each Finding carries the correct severity, file and line for its case
```

## A page far exceeding normal size reports a god-page finding

Verifies: Report a Finding with that smell's id, severity, file and line for every smell in the smell table, and add a `god-page` case to fixtures/tangled-suite so every smell has a fixture case.

```gherkin
Scenario: A page far exceeding normal size reports a god-page finding
  Given A page fixture class has many more public members and many more lines than a normal page
  When Saturday Atlas scans the suite containing that page
  Then A Finding with id `god-page` is reported at that page's file and line
```

## Scanning a valid suite with --out writes one HTML file and exits successfully

Verifies: Run `saturday-atlas scan <dir> --out atlas.html`, write one HTML file, and exit 0.

```gherkin
Scenario: Scanning a valid suite with --out writes one HTML file and exits successfully
  Given A valid Saturday suite directory
  When The user runs `saturday-atlas scan <dir> --out atlas.html`
  Then Exactly one HTML file is written at `atlas.html`
  And The command exits with status 0
```

## The --json option writes a JSON file with the four required top-level keys

Verifies: Given `--json <path>`, write a JSON file whose top-level keys are `meta`, `nodes`, `edges` and `findings`.

```gherkin
Scenario: The --json option writes a JSON file with the four required top-level keys
  Given A valid Saturday suite directory
  When The user runs the scan with `--json <path>`
  Then A JSON file is written at `<path>`
  And That file's top-level keys are exactly `meta`, `nodes`, `edges` and `findings`
```

## --fail-on error exits 1 when the scan finds an error-severity finding

Verifies: Given `--fail-on error`, exit 1 when any finding has severity `error`.

```gherkin
Scenario: --fail-on error exits 1 when the scan finds an error-severity finding
  Given Scanning the suite produces at least one Finding with severity `error`
  When The user runs the scan with `--fail-on error`
  Then The command exits with status 1
```

## --fail-on warning exits 1 when the scan finds an error- or warning-severity finding

Verifies: Given `--fail-on warning`, exit 1 when any finding has severity `error` or `warning`.

```gherkin
Scenario: --fail-on warning exits 1 when the scan finds an error- or warning-severity finding
  Given Scanning the suite produces at least one Finding with severity `error` or `warning`
  When The user runs the scan with `--fail-on warning`
  Then The command exits with status 1
```

## An unknown --fail-on value exits 2 with a usage message

Verifies: Given an unknown `--fail-on` value, exit 2 with a usage message.

```gherkin
Scenario: An unknown --fail-on value exits 2 with a usage message
  Given The user supplies a `--fail-on` value that is not a known severity
  When The user runs the scan with that unknown `--fail-on` value
  Then The command exits with status 2
  And A usage message is printed
```

## Scanning a missing directory exits 2 and writes no file

Verifies: Exit 2 with a message and write no file when the scanned directory does not exist.

```gherkin
Scenario: Scanning a missing directory exits 2 and writes no file
  Given The directory given to scan does not exist on disk
  When The user runs `saturday-atlas scan` against that missing directory
  Then The command exits with status 2
  And A message is printed
  And No HTML or JSON file is written
```

## Scanning a directory with no Saturday classes writes an empty map and exits successfully

Verifies: Write an empty map and exit 0 when the scanned directory holds no Saturday classes.

```gherkin
Scenario: Scanning a directory with no Saturday classes writes an empty map and exits successfully
  Given The scanned directory contains no Saturday site-model classes
  When The user runs `saturday-atlas scan` against that directory
  Then An Atlas with empty nodes, edges and findings is written
  And The command exits with status 0
```

## A file with a syntax error is reported on stderr without stopping the rest of the scan

Verifies: Report a file with a syntax error on stderr and continue scanning the rest of the suite.

```gherkin
Scenario: A file with a syntax error is reported on stderr without stopping the rest of the scan
  Given One file in the scanned suite has a TypeScript syntax error
  And The rest of the suite's files are valid
  When The user runs `saturday-atlas scan` against that suite
  Then The syntax-error file's path is reported on stderr
  And The remaining files' classes, edges and findings still appear in the Atlas
```

## A symbolic link pointing outside the scanned directory is not followed

Verifies: Do not follow a symbolic link that points outside the scanned directory.

```gherkin
Scenario: A symbolic link pointing outside the scanned directory is not followed
  Given The scanned directory contains a symbolic link whose target resolves outside that directory
  When The user runs `saturday-atlas scan` against that directory
  Then The file outside the scanned directory that the link points to is not included in the scan
```

## The Atlas HTML file carries only the source lines each finding's snippet quotes

Verifies: Keep the Atlas HTML file free of any source line beyond the line each finding's snippet quotes, after the resolver change.

```gherkin
Scenario: The Atlas HTML file carries only the source lines each finding's snippet quotes
  Given Scanning the suite produces Findings whose snippets each quote a single source line
  When Saturday Atlas writes the Atlas HTML file
  Then The HTML file contains none of the scanned suite's source lines other than the lines each Finding's snippet quotes
```

## Scanning apps/ye-olde-magic-shop completes within the 5-second budget

Verifies: Scan apps/ye-olde-magic-shop in under 5 seconds, and record the measured time.

```gherkin
Scenario: Scanning apps/ye-olde-magic-shop completes within the 5-second budget
  Given The `apps/ye-olde-magic-shop` suite
  When The user runs `saturday-atlas scan` against `apps/ye-olde-magic-shop`
  Then The scan completes in under 5 seconds
  And The measured scan time is recorded in the QA report
```
