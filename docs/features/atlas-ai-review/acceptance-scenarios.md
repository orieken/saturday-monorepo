---
feature: "atlas-ai-review"
bounded_context: ""
domain_terms: ["Site Model", "Layer", "Dependency (Edge)", "Verdict", "Smell", "Finding", "Atlas", "Layer map", "Preset", "Layer rule", "Matcher", "Unmapped node", "Review", "Rules pack", "Rule id", "Review input", "Provider"]
files_touched: []
issue_refs: ["intake/atlas-ai-review", "features/saturday-atlas-ai-review.md"]
linked_adrs: []
linked_kis: []
---

# Acceptance Scenarios: atlas-ai-review

## Running review on a directory produces an HTML report with a review panel

Verifies: Add `saturday-atlas review <dir> --out <file>`. It MUST scan, review, and write the HTML report with the review panel.

```gherkin
Scenario: Running review on a directory produces an HTML report with a review panel
  Given A valid credential is configured
  And The target directory contains a scannable Saturday site model
  When The user runs `saturday-atlas review <dir> --out <file>`
  Then An HTML report is written to the given output file
  And The written report includes the review panel
```

## Credentials come only from the SDK's own lookup, never from the scanned directory

Verifies: Resolve credentials only through the SDK's default lookup: `ANTHROPIC_API_KEY`, or an `ant auth login` profile. Never read a key from the scanned directory, and never write one anywhere.

```gherkin
Scenario: Credentials come only from the SDK's own lookup, never from the scanned directory
  Given The scanned directory contains a file holding an API-key-shaped string
  And ANTHROPIC_API_KEY is set, or an `ant auth login` profile exists
  When The user runs the review command
  Then The credential used comes from the environment variable or the auth profile
  And No credential is read from any file inside the scanned directory
  And No credential is written to any file
```

## Reviewing without a credential and without --dry-run fails fast

Verifies: Given no credential and no `--dry-run`, exit 3 before scanning and print how to set a credential.

```gherkin
Scenario: Reviewing without a credential and without --dry-run fails fast
  Given No ANTHROPIC_API_KEY is set and no `ant auth login` profile exists
  When The user runs the review command without --dry-run
  Then The command exits with status code 3
  And The command prints how to set a credential
  And The target directory is not scanned
```

## Multiple --rules documents are each folded into the rules pack

Verifies: Accept repeatable `--rules <path>` for the team's own Markdown or text rules documents.

```gherkin
Scenario: Multiple --rules documents are each folded into the rules pack
  Given Two team-authored Markdown rules documents exist
  When The user runs the review command with --rules given once for each document
  Then Both rules documents are included in the rules pack sent for review
```

## Source text is withheld unless --include-source is given

Verifies: Accept `--include-source`. Without it, send no source text to the provider.

```gherkin
Scenario: Source text is withheld unless --include-source is given
  Given Findings exist that name source files
  When The user runs the review command without --include-source
  Then No source file text is sent to the review provider
```

## Dry run previews the review input without sending anything or requiring a credential

Verifies: Given `--dry-run`, print the review input and its token count, send nothing, and exit 0. No credential is needed.

```gherkin
Scenario: Dry run previews the review input without sending anything or requiring a credential
  Given No credential is configured
  When The user runs the review command with --dry-run
  Then The review input and its token count are printed
  And No request is sent to the provider
  And The command exits with status code 0
```

## The --max-input-tokens flag overrides the 150000 default ceiling

Verifies: Accept `--max-input-tokens <n>`, defaulting to 150000.

```gherkin
Scenario: The --max-input-tokens flag overrides the 150000 default ceiling
  Given A credential is configured
  When The user runs the review command with --max-input-tokens set to 50000
  Then The review input is governed by a 50000 token ceiling instead of the 150000 default
```

## The review input always includes the full site model, findings, preset, and rules pack

Verifies: Always send the nodes and edges with their layers and verdicts, the findings, the preset, and the rules pack.

```gherkin
Scenario: The review input always includes the full site model, findings, preset, and rules pack
  Given A scan has produced nodes, edges, layers, verdicts, and findings for the target directory
  When The user runs the review command
  Then The review input sent to the provider includes every node and edge with its layer and verdict
  And The review input includes the findings, the preset name, and the rules pack
```

## The default rules pack includes the Saturday Site-Centric rules and the Atlas layer and smell tables

Verifies: Ship the Saturday Site-Centric rules and the Atlas layer and smell tables as the default rules pack.

```gherkin
Scenario: The default rules pack includes the Saturday Site-Centric rules and the Atlas layer and smell tables
  Given No --rules flag is given
  When The user runs the review command
  Then The rules pack sent for review includes the Saturday Site-Centric rules
  And The rules pack includes the Atlas layer and smell tables
```

## Included source is capped at 40 files, ordered by error-finding count then by path

Verifies: Given `--include-source`, also send the `.ts` and `.js` files named in error findings: at most 40, most error findings first, then by path.

```gherkin
Scenario: Included source is capped at 40 files, ordered by error-finding count then by path
  Given More than 40 .ts and .js files are named in error findings, with differing numbers of error findings per file
  When The user runs the review command with --include-source
  Then At most 40 files are sent as source
  And Files with more error findings are sent before files with fewer
  And Files tied on error-finding count are ordered by path, ascending
```

## Token- and key-shaped strings in sent source are redacted and counted

Verifies: Replace strings in sent source that look like tokens or keys with `[redacted]`, and print how many were replaced.

```gherkin
Scenario: Token- and key-shaped strings in sent source are redacted and counted
  Given A file selected for inclusion contains a string shaped like an API token or key
  When The user runs the review command with --include-source
  Then The token- or key-shaped string is replaced with [redacted] in the text sent to the provider
  And The number of replacements made is printed before sending
```

## Over the token ceiling, green edges are dropped first, and persistent overage exits without sending

Verifies: Above the token ceiling, drop green edges first. If still over it, exit 5 and name the largest remaining part.

```gherkin
Scenario: Over the token ceiling, green edges are dropped first, and persistent overage exits without sending
  Given The review input exceeds the configured token ceiling
  When The user runs the review command
  Then Green edges are removed from the review input first
  And If the input is still over the ceiling after removing all green edges, the command exits with status code 5 and names the largest remaining part
  And Nothing is sent to the provider when exit code 5 occurs
```

## A pre-send summary prints counts, the file list, and the token count

Verifies: Before sending, print the counts, the file list, and the token count.

```gherkin
Scenario: A pre-send summary prints counts, the file list, and the token count
  Given A credential is configured and --dry-run is not given
  When The user runs the review command
  Then Before any request is sent, the command prints the relevant counts, the list of included files, and the total token count
```

## The review requests a structured response with a summary, per-rule verdicts, and up to three ranked changes

Verifies: Request structured output: a summary, one verdict per rule id (`pass`, `warn`, or `fail`, each with node ids as evidence), and at most three ranked changes.

```gherkin
Scenario: The review requests a structured response with a summary, per-rule verdicts, and up to three ranked changes
  Given A credential is configured
  When The user runs the review command
  Then The request asks for a summary
  And The request asks for one verdict per rule id, each pass, warn, or fail, with node ids as evidence
  And The request asks for at most three ranked changes
```

## Claims citing an unknown node id are dropped and counted, while valid claims are kept

Verifies: Drop any claim whose node id is not in the map. Show the rest, and state how many were dropped.

```gherkin
Scenario: Claims citing an unknown node id are dropped and counted, while valid claims are kept
  Given The provider's structured response includes one claim citing a node id that is not in the Atlas map, alongside other claims citing valid node ids
  When The response is processed
  Then The claim citing the unknown node id is dropped
  And The remaining valid claims are shown
  And The report states how many claims were dropped
```

## The review panel renders as plain text with at most one quoted source line per claim

Verifies: Render the review with `textContent` only. The panel MUST NOT quote more than one source line per claim.

```gherkin
Scenario: The review panel renders as plain text with at most one quoted source line per claim
  Given A review response has been received and validated
  When The HTML report is rendered
  Then The review panel's content is set using textContent only
  And No claim in the panel quotes more than one line of source
```

## The review panel footer shows the model name, the date, and the input token count

Verifies: Show the model name, the date, and the input token count in the panel footer.

```gherkin
Scenario: The review panel footer shows the model name, the date, and the input token count
  Given A review response has been received and validated
  When The HTML report is rendered
  Then The review panel footer shows the model name used for the review
  And The footer shows the date of the review
  And The footer shows the input token count
```

## Only the Anthropic adapter imports the provider SDK

Verifies: Define the `ReviewProvider` interface in the domain layer. Only the adapter MAY import `@anthropic-ai/sdk`. A test MUST enforce this.

```gherkin
Scenario: Only the Anthropic adapter imports the provider SDK
  Given The codebase defines a ReviewProvider interface in the domain layer
  When The codebase is checked for imports of the Anthropic SDK
  Then Only the Anthropic adapter's source file imports the Anthropic SDK
  And No other file imports it
```

## The --model flag overrides the default model, claude-opus-5-6

Verifies: Ship one Anthropic adapter. The default model is the named constant `claude-opus-5-6`; `--model` changes it.

```gherkin
Scenario: The --model flag overrides the default model, claude-opus-5-6
  Given A credential is configured
  When The user runs the review command with --model set to a different model name
  Then The request uses the given model name instead of the default claude-opus-5-6
```

## A failing provider is retried only by the SDK's own policy, never by a custom loop

Verifies: Use adaptive thinking and streaming, `max_tokens` 8000, a 120-second request timeout, and the SDK's own 2 retries. Add no custom retry loop.

```gherkin
Scenario: A failing provider is retried only by the SDK's own policy, never by a custom loop
  Given The review provider fails twice before succeeding on the third attempt
  When The user runs the review command
  Then The provider is called no more than the SDK's own allowance of 2 retries
  And The review still completes successfully
  And The request carries a 120 second timeout and a max_tokens of 8000
```

## A refusal or schema enforcement failure produces the Atlas report without a review panel

Verifies: Given a `refusal` or `schema_enforcement_failed` stop reason, write the report without the review panel, print why, and exit 4.

```gherkin
Scenario: A refusal or schema enforcement failure produces the Atlas report without a review panel
  Given The review provider returns a refusal or schema_enforcement_failed stop reason
  When The user runs the review command
  Then The HTML report is written without a review panel
  And The reason is printed
  And The command exits with status code 4
```

## A provider timeout or error still produces the normal Atlas report

Verifies: Given a timeout or a provider error, write the normal Atlas report and exit 4.

```gherkin
Scenario: A provider timeout or error still produces the normal Atlas report
  Given The review provider request times out or returns an error
  When The user runs the review command
  Then The normal Atlas report is written
  And The command exits with status code 4
```

## The API key never appears in output, reports, or error messages

Verifies: Never let the API key appear in the report, logs, `--dry-run` output, or any error message.

```gherkin
Scenario: The API key never appears in output, reports, or error messages
  Given A credential is configured
  When The user runs the review command across its dry-run, success, refusal, timeout, and over-ceiling paths
  Then The API key does not appear in the written report
  And The API key does not appear in any printed output
  And The API key does not appear in any error message
```

## The automated test suite exercises review entirely through a fake provider

Verifies: Use a fake `ReviewProvider` in every automated test. CI MUST make no network call and MUST NOT set a key.

```gherkin
Scenario: The automated test suite exercises review entirely through a fake provider
  Given The automated test suite runs in CI
  When The review command's behavior is tested
  Then Every test uses a fake review provider in place of the real one
  And No test makes a network call
  And No test requires ANTHROPIC_API_KEY to be set
```

## Scanning alone never calls the provider

Verifies: Keep `scan` making no network call; only `review` calls the provider.

```gherkin
Scenario: Scanning alone never calls the provider
  Given A target directory to scan
  When The user runs the scan command
  Then No network call is made
  And Only the review command calls the review provider
```

## The README documents exactly what data leaves the machine with and without --include-source

Verifies: State in the README exactly what leaves the machine with and without `--include-source`.

```gherkin
Scenario: The README documents exactly what data leaves the machine with and without --include-source
  Given The project's README
  When A reader looks up what the review command sends to the provider
  Then The README states exactly what is sent without --include-source
  And The README states exactly what is sent with --include-source
```

## Adding the review feature changes only the saturday-atlas importer's entries in the lockfile

Verifies: Keep the `pnpm-lock.yaml` diff limited to the `saturday-atlas` importer's entries.

```gherkin
Scenario: Adding the review feature changes only the saturday-atlas importer's entries in the lockfile
  Given The repository's pnpm-lock.yaml before this feature's dependency changes
  When The feature's new dependencies are added
  Then The resulting diff to pnpm-lock.yaml touches only the saturday-atlas importer's entries
```
