---
feature: "atlas-page-test"
bounded_context: ""
domain_terms: []
files_touched: []
issue_refs: ["atlas-page-test"]
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-page-test

## Opening the generated atlas from disk makes no network requests

Verifies: Open the generated atlas HTML from disk and confirm it makes zero network requests.

```gherkin
Scenario: Opening the generated atlas from disk makes no network requests
  Given The atlas HTML has been generated for fixtures/tangled-suite
  When A user opens the generated atlas HTML file directly from disk in a browser and interacts with it
  Then No network request fires beyond the initial local file:// document load
  And Every request observed during navigation and subsequent interaction stays confined to that one document load
```

## Every class and test file touching the site model appears as a node in its layer

Verifies: Confirm each class and each test file touching the site model appears as a node in its layer's column.

```gherkin
Scenario: Every class and test file touching the site model appears as a node in its layer
  Given The atlas has been generated for fixtures/tangled-suite
  When A user views the rendered atlas page
  Then Every class and every test file touching the site model appears as a node
  And Each node appears under its layer's column title
```

## A good edge renders green and animates in its direction

Verifies: Confirm a good edge renders green and animates in its direction.

```gherkin
Scenario: A good edge renders green and animates in its direction
  Given The atlas has been generated for a suite containing a good dependency edge
  When A user views the rendered atlas page
  Then The good edge renders in green
  And The good edge animates in its direction of flow
```

## A sideways edge renders amber and stays still

Verifies: Confirm a sideways edge renders amber and does not flash.

```gherkin
Scenario: A sideways edge renders amber and stays still
  Given The atlas has been generated for a suite containing a sideways dependency edge
  When A user views the rendered atlas page
  Then The sideways edge renders in amber
  And The sideways edge does not flash
```

## A wrong edge renders red and flashes

Verifies: Confirm a wrong edge renders red and flashes.

```gherkin
Scenario: A wrong edge renders red and flashes
  Given The atlas has been generated for a suite containing a wrong dependency edge
  When A user views the rendered atlas page
  Then The wrong edge renders in red
  And The wrong edge flashes
```

## Reduced motion stops edge animation but keeps wrong edges red

Verifies: Confirm that when the browser requests reduced motion, no edge animates and red edges stay red.

```gherkin
Scenario: Reduced motion stops edge animation but keeps wrong edges red
  Given The browser has requested reduced motion
  And The atlas has been generated for a suite containing good, sideways and wrong edges
  When A user views the rendered atlas page under the reduced-motion preference
  Then No edge animates
  And Every wrong edge keeps its red stroke colour
```

## Clicking a node dims unrelated elements and the panel shows its connections

Verifies: Confirm clicking a node dims every unconnected node and edge, and the panel lists its dependencies, dependents, registered elements and findings.

```gherkin
Scenario: Clicking a node dims unrelated elements and the panel shows its connections
  Given The atlas has been generated for fixtures/tangled-suite
  When A user clicks a node
  Then Every node and edge not connected to the clicked node gains a dimmed appearance
  And The panel lists the clicked node's dependencies under 'Depends on'
  And The panel lists the clicked node's dependents under 'Used by'
  And The panel lists the clicked node's registered elements when any exist
  And The panel lists the clicked node's findings when any exist
```

## Clicking a finding selects its node and shows the file and line

Verifies: Confirm clicking a finding selects the node it is about and the panel shows the file and line.

```gherkin
Scenario: Clicking a finding selects its node and shows the file and line
  Given The atlas has been generated for a suite containing a node with a finding
  When A user clicks a finding
  Then The node the finding is about becomes selected
  And The panel shows the finding's file and line
```

## Switching on 'Problems only' hides clean nodes and good edges

Verifies: Confirm switching on 'Problems only' hides every green edge and every node with no finding and no amber or red edge.

```gherkin
Scenario: Switching on 'Problems only' hides clean nodes and good edges
  Given The atlas has been generated for a suite containing both clean and problem nodes and edges
  When A user switches on 'Problems only'
  Then Every green edge is hidden
  And Every node with no finding and no amber or red edge is hidden
```

## Literal script tags in a selector render as text instead of running

Verifies: Confirm a selector or file name holding literal <script> text renders as visible text and runs no script.

```gherkin
Scenario: Literal script tags in a selector render as text instead of running
  Given The atlas has been generated for a suite containing a registered element whose selector holds literal <script>alert(1)</script> text
  When A user views the panel for that registered element
  Then The literal <script> text renders as visible text
  And No script runs and no alert dialog fires
```

## The generated HTML carries no source line beyond what findings quote

Verifies: Confirm the HTML file holds no source line beyond the line each finding's snippet quotes.

```gherkin
Scenario: The generated HTML carries no source line beyond what findings quote
  Given The atlas has been generated for fixtures/tangled-suite
  When The generated HTML file is read as text
  Then The HTML contains no fixture source line that is not one of the findings' quoted snippets
```

## A 200-node atlas renders under 1 MB

Verifies: Measure the rendered HTML file's byte size for a 200-node atlas and confirm it is smaller than 1 MB.

```gherkin
Scenario: A 200-node atlas renders under 1 MB
  Given A synthetic atlas with 200 nodes has been generated via renderAtlasPage()
  When The rendered HTML file's byte size is measured
  Then The measured byte size is smaller than 1,048,576 bytes
  And The measured byte count is recorded
```

## The Page test suite passes locally after installing Chromium

Verifies: Run `pnpm --filter @orieken/saturday-atlas run test:page` locally after `pnpm exec playwright install chromium` and confirm it passes.

```gherkin
Scenario: The Page test suite passes locally after installing Chromium
  Given Chromium has been installed via pnpm exec playwright install chromium
  When A developer runs pnpm --filter @orieken/saturday-atlas run test:page
  Then The command exits successfully
  And Every Page acceptance-criterion scenario passes
```
