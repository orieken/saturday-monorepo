---
feature: "atlas-ci"
bounded_context: ""
domain_terms: []
files_touched: []
issue_refs: []
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-ci

## Pushing to main installs Playwright browsers and runs both saturday-atlas test suites

Verifies: build-and-test MUST run `pnpm exec playwright install --with-deps chromium`, then @orieken/saturday-atlas's `test` and `test:page` scripts, on every push to main and every pull request.

```gherkin
Scenario: Pushing to main installs Playwright browsers and runs both saturday-atlas test suites
  Given A commit is pushed to the main branch
  When The build-and-test job runs
  Then Playwright browsers are installed with `pnpm exec playwright install --with-deps chromium` before any saturday-atlas test step runs
  And The @orieken/saturday-atlas `test` script (Vitest with coverage) runs and passes
  And The @orieken/saturday-atlas `test:page` script (Playwright against tests/page.spec.ts) runs and passes
```

## Opening a pull request installs Playwright browsers and runs both saturday-atlas test suites

Verifies: build-and-test MUST run `pnpm exec playwright install --with-deps chromium`, then @orieken/saturday-atlas's `test` and `test:page` scripts, on every push to main and every pull request.

```gherkin
Scenario: Opening a pull request installs Playwright browsers and runs both saturday-atlas test suites
  Given A pull request is opened or updated against the repository
  When The build-and-test job runs
  Then Playwright browsers are installed with `pnpm exec playwright install --with-deps chromium` before any saturday-atlas test step runs
  And The @orieken/saturday-atlas `test` script (Vitest with coverage) runs and passes
  And The @orieken/saturday-atlas `test:page` script (Playwright against tests/page.spec.ts) runs and passes
```

## The atlas scan of the sample app never fails the build and its report is uploaded

Verifies: build-and-test MUST scan apps/ye-olde-magic-shop and upload the resulting atlas HTML and JSON as a build artifact, without failing the job on any finding the scan reports.

```gherkin
Scenario: The atlas scan of the sample app never fails the build and its report is uploaded
  Given The build-and-test job reaches the atlas scan step for apps/ye-olde-magic-shop
  When The atlas CLI scans apps/ye-olde-magic-shop and writes atlas.html and atlas.json with no --fail-on flag
  Then The scan step exits successfully regardless of any finding the scan reports
  And A later step uploads atlas.html and atlas.json as a build artifact
```

## The publish job never builds or publishes saturday-atlas

Verifies: @orieken/saturday-atlas MUST NOT appear in the publish job's Build Packages or Publish Packages step lists.

```gherkin
Scenario: The publish job never builds or publishes saturday-atlas
  Given The publish job's Build Packages and Publish Packages step lists in packages.yml
  When The publish job runs
  Then @orieken/saturday-atlas does not appear in the Build Packages step list
  And @orieken/saturday-atlas does not appear in the Publish Packages step list
```

## Every newly added workflow step is pinned to a commit SHA and the workflow declares explicit permissions

Verifies: Every new `uses:` step added to packages.yml MUST pin to a full commit SHA with a version comment, and the workflow MUST carry an explicit permissions: block.

```gherkin
Scenario: Every newly added workflow step is pinned to a commit SHA and the workflow declares explicit permissions
  Given packages.yml defines the build-and-test job with new `uses:` steps added for this feature
  When Each new `uses:` step is inspected
  Then Each new `uses:` step references a full 40-character commit SHA followed by a version comment
  And The workflow declares an explicit top-level permissions: block
```
