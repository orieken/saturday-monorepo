---
feature: "atlas-presets"
bounded_context: ""
domain_terms: ["Atlas", "Layer", "Layer map", "Layer rule", "Preset", "Matcher", "Unmapped node", "Dependency", "Edge", "Verdict", "Finding", "Smell", "Site Model"]
files_touched: []
issue_refs: ["atlas-presets"]
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-presets

## Atlas loads the configuration file from the scanned directory

Verifies: Atlas reads atlas.config.json from the scanned directory when the file exists.

```gherkin
Scenario: Atlas loads the configuration file from the scanned directory
  Given The scanned directory contains an atlas.config.json file
  When Atlas scans the directory
  Then Atlas applies the settings declared in atlas.config.json to the scan
```

## Atlas accepts a preset name and Layer rules, including a rule that assigns the Test layer

Verifies: atlas.config.json accepts preset (one preset name) and layers (a list of layer rules), where a rule MAY assign the test layer.

```gherkin
Scenario: Atlas accepts a preset name and Layer rules, including a rule that assigns the Test layer
  Given atlas.config.json declares one preset name and a list of layers rules
  And One of those Layer rules assigns the Test layer to a matching class
  When Atlas scans the directory
  Then Atlas accepts the configuration without error
  And Atlas places the matching class in the Test layer
```

## Layer rules from atlas.config.json are evaluated before the Preset's own rules and before the default test-path classification

Verifies: Atlas applies layers rules first, then the preset's own rules, then the default test-path classification; the first matching rule wins.

```gherkin
Scenario: Layer rules from atlas.config.json are evaluated before the Preset's own rules and before the default test-path classification
  Given atlas.config.json declares a Layer rule matching one class
  And The active Preset's own rules would classify that same class differently
  And The default test-path classification would also classify that same class differently
  When Atlas scans the directory
  Then Atlas places the class in the Layer named by the Layer rule from atlas.config.json, not the Layer the Preset or the default classification would have chosen
```

## The Layer rule from atlas.config.json wins over a matching Preset rule, and the detail panel names it

Verifies: A class matches both a layers rule and a preset rule: the layers rule wins and the detail panel names it.

```gherkin
Scenario: The Layer rule from atlas.config.json wins over a matching Preset rule, and the detail panel names it
  Given A class matches both a Layer rule declared in atlas.config.json and one of the active Preset's own rules
  When Atlas scans the directory
  Then Atlas places the class in the Layer named by the atlas.config.json Layer rule
  And The node's detail panel in the Atlas report names that Layer rule as the rule that placed it
```

## Scan fails on an unknown config key, Layer name, or Preset name

Verifies: Given atlas.config.json with an unknown key, layer, or preset name, scan MUST exit 2 and name the offending field.

```gherkin
Scenario: Scan fails on an unknown config key, Layer name, or Preset name
  Given atlas.config.json contains an unknown top-level key, an unknown Layer name, or an unknown Preset name
  When Atlas scans the directory
  Then Atlas exits with status code 2
  And Atlas's error message names the offending field
```

## Atlas accepts only glob syntax in name and path Matchers

Verifies: name and path matchers MUST be globs using only * and **, with no regular expression syntax accepted.

```gherkin
Scenario: Atlas accepts only glob syntax in name and path Matchers
  Given A Layer rule in atlas.config.json uses only * and ** wildcards in its name Matcher or path Matcher
  When Atlas scans the directory
  Then Atlas accepts the Matcher and applies it as a glob
```

## Atlas rejects a regular-expression metacharacter in a name or path Matcher

Verifies: name and path matchers MUST be globs using only * and **, with no regular expression syntax accepted.

```gherkin
Scenario: Atlas rejects a regular-expression metacharacter in a name or path Matcher
  Given A Layer rule's name Matcher or path Matcher in atlas.config.json contains a regular-expression metacharacter such as [, ( or \
  When Atlas loads the configuration
  Then Atlas exits with status code 2 at config-load time
  And Atlas's error message names the offending field
```

## Atlas rejects an absolute or path-traversal path Matcher

Verifies: Given a path matcher that is absolute or contains .., scan MUST exit 2.

```gherkin
Scenario: Atlas rejects an absolute or path-traversal path Matcher
  Given A Layer rule's path Matcher in atlas.config.json is an absolute path or contains a .. segment
  When Atlas loads the configuration
  Then Atlas exits with status code 2 before any scanning begins
  And Atlas's error message names the offending field
```

## --preset on the command line overrides the Preset named in atlas.config.json

Verifies: The CLI accepts --preset <name>, which overrides the preset named in atlas.config.json.

```gherkin
Scenario: --preset on the command line overrides the Preset named in atlas.config.json
  Given atlas.config.json names one Preset
  And The CLI is invoked with --preset naming a different, valid Preset
  When Atlas scans the directory
  Then Atlas applies the Preset passed via --preset
  And Atlas does not apply the Preset named in atlas.config.json
```

## init writes a starter config naming the detected Preset and one example Layer rule

Verifies: saturday-atlas init <dir> writes atlas.config.json with the detected preset and one example layers rule, including a _comment string the schema accepts.

```gherkin
Scenario: init writes a starter config naming the detected Preset and one example Layer rule
  Given A directory has no atlas.config.json file
  When The user runs saturday-atlas init <dir>
  Then Atlas writes atlas.config.json to the directory
  And The written file names the detected Preset
  And The written file includes one example Layer rule
  And The written file includes a _comment string that the config schema accepts
```

## init refuses to overwrite an existing config file

Verifies: Given an existing atlas.config.json, init MUST exit 2 and leave the file byte-for-byte unchanged.

```gherkin
Scenario: init refuses to overwrite an existing config file
  Given The target directory already has an atlas.config.json file
  When The user runs saturday-atlas init <dir>
  Then Atlas exits with status code 2
  And The existing atlas.config.json file is byte-for-byte unchanged
```

## Atlas detects the saturday Preset when any class extends a Saturday base class

Verifies: With no config file and no --preset flag, Atlas chooses a preset in this order: saturday when any class extends a Saturday base class; else playwright-fixtures when any file calls test.extend; else page-object when any class name ends in Page; else saturday.

```gherkin
Scenario: Atlas detects the saturday Preset when any class extends a Saturday base class
  Given No atlas.config.json exists in the scanned directory
  And No --preset flag is passed
  And At least one class in the suite extends a Saturday base class
  When Atlas scans the directory
  Then Atlas selects the saturday Preset
```

## Atlas detects the playwright-fixtures Preset when no Saturday base class is used but test.extend is called

Verifies: With no config file and no --preset flag, Atlas chooses a preset in this order: saturday when any class extends a Saturday base class; else playwright-fixtures when any file calls test.extend; else page-object when any class name ends in Page; else saturday.

```gherkin
Scenario: Atlas detects the playwright-fixtures Preset when no Saturday base class is used but test.extend is called
  Given No atlas.config.json exists in the scanned directory
  And No --preset flag is passed
  And No class in the suite extends a Saturday base class
  And At least one file in the suite calls test.extend
  When Atlas scans the directory
  Then Atlas selects the playwright-fixtures Preset
```

## Atlas detects the page-object Preset when neither a Saturday base class nor test.extend is present but *Page classes exist

Verifies: With no config file and no --preset flag, Atlas chooses a preset in this order: saturday when any class extends a Saturday base class; else playwright-fixtures when any file calls test.extend; else page-object when any class name ends in Page; else saturday.

```gherkin
Scenario: Atlas detects the page-object Preset when neither a Saturday base class nor test.extend is present but *Page classes exist
  Given No atlas.config.json exists in the scanned directory
  And No --preset flag is passed
  And No class in the suite extends a Saturday base class
  And No file in the suite calls test.extend
  And At least one class name in the suite ends in Page
  When Atlas scans the directory
  Then Atlas selects the page-object Preset
```

## Atlas reports page-object as the detected Preset for a suite of 12 classes named *Page

Verifies: preset: page-object (12 classes named *Page)

```gherkin
Scenario: Atlas reports page-object as the detected Preset for a suite of 12 classes named *Page
  Given No atlas.config.json exists in the scanned directory
  And No --preset flag is passed
  And The suite contains 12 classes named *Page and no Saturday base classes or test.extend calls
  When Atlas scans the directory
  Then Atlas selects the page-object Preset
  And Atlas's one-line output reports "preset: page-object (12 classes named *Page)"
```

## Atlas defaults to the saturday Preset when none of the detection signals are present

Verifies: preset: saturday (default)

```gherkin
Scenario: Atlas defaults to the saturday Preset when none of the detection signals are present
  Given No atlas.config.json exists in the scanned directory
  And No --preset flag is passed
  And No class in the suite extends a Saturday base class
  And No file in the suite calls test.extend
  And No class name in the suite ends in Page
  When Atlas scans the directory
  Then Atlas selects the saturday Preset
  And Atlas's one-line output reports "preset: saturday (default)"
```

## Atlas announces the chosen Preset and the reason it was chosen

Verifies: Atlas prints the chosen preset and its reason on one line, and shows the preset name in the report's page header.

```gherkin
Scenario: Atlas announces the chosen Preset and the reason it was chosen
  Given Atlas has chosen a Preset, whether from detection, from atlas.config.json, or from --preset
  When Atlas finishes scanning
  Then Atlas prints the chosen Preset name and the reason it was chosen on a single line
  And The Atlas report's page header shows the chosen Preset name
```

## Direction rules apply identically to every Dependency between two mapped nodes, regardless of Preset

Verifies: Atlas judges every dependency between two mapped nodes with the existing Atlas-spec direction rules, regardless of which preset is active.

```gherkin
Scenario: Direction rules apply identically to every Dependency between two mapped nodes, regardless of Preset
  Given A Dependency connects two nodes that both have an assigned Layer
  And Any Preset is active, whether detected, configured, or passed via --preset
  When Atlas scans the directory
  Then Atlas judges that Dependency's Verdict using the same Atlas-spec direction rules it uses under every other Preset
```

## A Dependency touching an Unmapped node carries no Verdict and raises no Finding

Verifies: An edge touching an unmapped node MUST receive no verdict and MUST NOT produce a finding.

```gherkin
Scenario: A Dependency touching an Unmapped node carries no Verdict and raises no Finding
  Given A Dependency connects a mapped node to a node that no Layer rule matched
  When Atlas scans the directory
  Then Atlas assigns no Verdict to that Dependency
  And Atlas raises no Finding for that Dependency
```

## raw-locator-in-page and assertion-in-model also apply to classes in the Partial layer

Verifies: Each smell keeps the layers defined in the Atlas spec, except raw-locator-in-page and assertion-in-model, which also apply to the partial layer.

```gherkin
Scenario: raw-locator-in-page and assertion-in-model also apply to classes in the Partial layer
  Given A class in the Partial layer contains a raw locator or an assertion
  When Atlas scans the directory
  Then Atlas raises the raw-locator-in-page Finding, or the assertion-in-model Finding, for that Partial-layer class
```

## Every other Smell keeps the Layers the Atlas spec already defines for it

Verifies: Each smell keeps the layers defined in the Atlas spec, except raw-locator-in-page and assertion-in-model, which also apply to the partial layer.

```gherkin
Scenario: Every other Smell keeps the Layers the Atlas spec already defines for it
  Given A Smell other than raw-locator-in-page or assertion-in-model would otherwise apply to a class in the Partial layer
  When Atlas scans the directory
  Then Atlas does not raise that Finding for the Partial-layer class, matching the Layers already defined in the Atlas spec for that Smell
```

## test-bypasses-model stays silent when the Layer map has placed no Site, Flow, or Page class

Verifies: test-bypasses-model fires only when the layer map has placed at least one site, flow, or page class.

```gherkin
Scenario: test-bypasses-model stays silent when the Layer map has placed no Site, Flow, or Page class
  Given The Layer map has placed no Site, Flow, or Page class in the scanned suite
  When Atlas scans the directory
  Then Atlas does not raise the test-bypasses-model Finding
```

## test-bypasses-model fires once at least one Site, Flow, or Page class is mapped

Verifies: test-bypasses-model fires only when the layer map has placed at least one site, flow, or page class.

```gherkin
Scenario: test-bypasses-model fires once at least one Site, Flow, or Page class is mapped
  Given The Layer map has placed at least one Site, Flow, or Page class in the scanned suite
  And A test bypasses the model in a way the existing test-bypasses-model rule already detects
  When Atlas scans the directory
  Then Atlas raises the test-bypasses-model Finding
```

## The report shows Unmapped nodes in a dedicated No-layer column

Verifies: The report shows unmapped nodes in a "No layer" column at the right of the existing layer columns.

```gherkin
Scenario: The report shows Unmapped nodes in a dedicated No-layer column
  Given The scanned suite has one or more Unmapped nodes
  When Atlas generates the report
  Then The report shows the Unmapped nodes in a "No layer" column
  And The "No layer" column appears to the right of the existing Layer columns
```

## Atlas reports one info-level Finding summarizing the Unmapped classes

Verifies: Atlas adds one info finding, unmapped-classes, carrying the unmapped count and the first 8 unmapped class names.

```gherkin
Scenario: Atlas reports one info-level Finding summarizing the Unmapped classes
  Given The scanned suite has one or more Unmapped classes
  When Atlas scans the directory
  Then Atlas adds exactly one info-severity Finding named unmapped-classes
  And That Finding carries the total count of Unmapped classes
  And That Finding lists the first 8 Unmapped class names
```

## The node detail panel names the rule that placed a node in its Layer

Verifies: The node detail panel shows which rule placed a node in its layer.

```gherkin
Scenario: The node detail panel names the rule that placed a node in its Layer
  Given A node in the Atlas report has been placed in a Layer by some Layer rule
  When A user opens that node's detail panel in the Atlas report
  Then The detail panel shows which Layer rule placed the node in its Layer
```

## The saturday Preset reproduces today's exact fixtures/tangled-suite result with no config

Verifies: With no config, the saturday preset MUST reproduce today's exact result on fixtures/tangled-suite: 18 green, 1 amber, 4 red edges, and the same findings as before this feature.

```gherkin
Scenario: The saturday Preset reproduces today's exact fixtures/tangled-suite result with no config
  Given No atlas.config.json exists in fixtures/tangled-suite
  And No --preset flag is passed
  When Atlas scans fixtures/tangled-suite
  Then Atlas reports 18 green Dependencies, 1 amber Dependency, and 4 red Dependencies
  And Atlas reports the same Findings it reported before this feature was added
```

## The detected page-object Preset maps at least 90% of fixtures/page-object-suite and shows its one wrong-direction Dependency as red

Verifies: With no config, fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/ MUST each map at least 90% of their classes using the detected preset, and each MUST show its one wrong-direction dependency as red.

```gherkin
Scenario: The detected page-object Preset maps at least 90% of fixtures/page-object-suite and shows its one wrong-direction Dependency as red
  Given No atlas.config.json exists in fixtures/page-object-suite
  And No --preset flag is passed
  When Atlas scans fixtures/page-object-suite
  Then Atlas maps at least 90% of the suite's classes using the detected Preset
  And Atlas shows the suite's one wrong-direction Dependency as red
```

## The detected playwright-fixtures Preset maps at least 90% of fixtures/playwright-fixtures-suite and shows its one wrong-direction Dependency as red

Verifies: With no config, fixtures/page-object-suite/ and fixtures/playwright-fixtures-suite/ MUST each map at least 90% of their classes using the detected preset, and each MUST show its one wrong-direction dependency as red.

```gherkin
Scenario: The detected playwright-fixtures Preset maps at least 90% of fixtures/playwright-fixtures-suite and shows its one wrong-direction Dependency as red
  Given No atlas.config.json exists in fixtures/playwright-fixtures-suite
  And No --preset flag is passed
  When Atlas scans fixtures/playwright-fixtures-suite
  Then Atlas maps at least 90% of the suite's classes using the detected Preset
  And Atlas shows the suite's one wrong-direction Dependency as red
```

## Atlas treats atlas.config.json as inert data, never as code

Verifies: atlas.config.json parsing MUST treat the file as data only: glob matchers limited to * and **, no regular expressions, no absolute or .. paths, no code execution, and no network access.

```gherkin
Scenario: Atlas treats atlas.config.json as inert data, never as code
  Given atlas.config.json is present in the scanned directory
  When Atlas parses the configuration
  Then Atlas limits glob Matchers to * and ** syntax
  And Atlas accepts no regular-expression syntax
  And Atlas rejects any absolute path or any path containing a .. segment
  And Atlas executes no code found in the file
  And Atlas makes no network access while parsing the file
```

## Parsing atlas.config.json stays within the scan's performance budget

Verifies: Config parsing MUST add less than 100 ms to a scan of apps/ye-olde-magic-shop.

```gherkin
Scenario: Parsing atlas.config.json stays within the scan's performance budget
  Given apps/ye-olde-magic-shop has an atlas.config.json file
  When Atlas scans apps/ye-olde-magic-shop
  Then Parsing atlas.config.json adds less than 100 ms to the scan's total time
```

## A new schema-validation dependency stays scoped to the saturday-atlas package

Verifies: If a schema-validation dependency is added for atlas.config.json, the pnpm-lock.yaml diff MUST stay limited to the saturday-atlas importer.

```gherkin
Scenario: A new schema-validation dependency stays scoped to the saturday-atlas package
  Given The implementation adds a schema-validation dependency for atlas.config.json
  When The dependency is installed and pnpm-lock.yaml is regenerated
  Then The pnpm-lock.yaml diff is limited to the saturday-atlas importer
```
