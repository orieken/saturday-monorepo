# @orieken/saturday-atlas

![Saturday Atlas walking through a tangled suite: a page that runs a flow, an element that reaches into a page, a page that imports a step file](docs/atlas-demo.gif)

[Watch the 30-second demo (MP4)](docs/atlas-demo.mp4). Regenerate both with `pnpm demo:media`. To
record a review in a terminal, see [Recording demos](../../docs/recording-demos.md).

Saturday Atlas reads a suite's `.ts`, `.mjs`, `.cjs` and `.js` source and draws its site model as a
map: tests, sites, flows, pages, partials and elements in columns, left to right. It does not run
the tests.

The scanner resolves every class reference through a `ts.Program` type checker, not by matching
identifier text. Two classes with the same name in different files, an aliased import, a class
re-exported through a barrel `index.ts`, and an instance export (`export default new LoginPage()`
or `export const loginPage = new LoginPage()`) each resolve to the class their own file actually
imports or instantiates.

- A dependency that points **down** the layers (Test → Site → Flow → Page → Partial → Element) is
  green and flows in its direction.
- A dependency that points **back up** (a page that runs a flow, an element that knows its page, model
  code that imports a step file) is red and flashes.
- A page that depends on another page is amber: the hand-off belongs in a flow.

The side panel lists every smell with its file, line and the offending line of code.

## Use

```bash
pnpm --filter @orieken/saturday-atlas atlas scan ../../apps/ye-olde-magic-shop --out atlas.html --json atlas.json
```

| Flag | Effect |
|---|---|
| `--out <file>` | The HTML map. One file, no network. Default `atlas.html`. |
| `--json <file>` | The same graph and findings as JSON, for CI or another tool. |
| `--fail-on error\|warning` | Exit 1 when a finding has that severity or worse. |
| `--preset saturday\|page-object\|playwright-fixtures` | Use this preset. Overrides `atlas.config.json` and auto-detection. |

`fixtures/tangled-suite/` is a small suite with one of each smell. Scan it to see every colour.
`fixtures/page-object-suite/` and `fixtures/playwright-fixtures-suite/` show the `page-object` and
`playwright-fixtures` presets on suites that do not extend any Saturday base class. Each has one
deliberate wrong-direction dependency for the report to surface.

`benchmarks/` holds six sample suites: three in other teams' page-object styles (Playwright,
Cypress, WebdriverIO) with the same smells planted in each, and two before-and-after pairs (a suite
with no standards, and tests an agent wrote with no rules, each refactored into a Saturday suite).
`pnpm benchmark` scans them and writes `benchmarks/RESULTS.md`, which shows what Atlas catches and
misses on each.

## Review

```bash
export ANTHROPIC_API_KEY=sk-ant-...
pnpm --filter @orieken/saturday-atlas atlas review ../../apps/ye-olde-magic-shop --out atlas.html
```

`review` scans the directory, sends the site model to your own Anthropic account, and adds a
validated review panel to the same self-contained HTML report `scan` writes. `scan` itself still
makes no network call; only `review` does.

| Flag | Effect |
|---|---|
| `--out <file>` | The HTML map, with the review panel added. Default `atlas.html`. |
| `--rules <path>` | Your own Markdown or text rules document. Repeatable. Its rule id comes from its first heading, or its file name if it has none. A file that is not Markdown or text is skipped, with a printed warning. |
| `--include-source` | Also send the `.ts`/`.js` files named in an error finding — see "What leaves the machine" below. |
| `--dry-run` | Print the review input and its token count. Send nothing. Exit 0. Needs no credential. |
| `--max-input-tokens <n>` | The token ceiling for the review input. Default `150000`. |
| `--provider <name>` | `anthropic` (default) or `ollama`. See "Reviewing with a local model" below. |
| `--model <name>` | The model to call. Default `claude-opus-5-6` for `anthropic`; required for `ollama`. |

### Credentials

`review` resolves a credential exactly as the Anthropic SDK does, and no other way: the
`ANTHROPIC_API_KEY` environment variable, or an `ant auth login` profile. It never reads a key from
the directory it scans, and never writes, logs, or prints one — in `--dry-run` output or any error
message either. With no credential and no `--dry-run`, it prints how to set one and exits 3 before
scanning.

The default model, `claude-opus-5-6`, needs your Anthropic organization to keep 30-day data
retention. An organization under zero data retention gets an error from it. Pass `--model` with a
model your organization can use, for example `--model claude-opus-5-5`.

### Reviewing with a local model

`--provider ollama` sends the same review to a model served by a local
[Ollama](https://ollama.com) instead of your Anthropic account. It needs no credential and no API
credits, and with the default host nothing leaves the machine.

```sh
ollama pull qwen3.5:9b
saturday-atlas review apps/ye-olde-magic-shop --provider ollama --model qwen3.5:9b --out review.html
```

- It calls Ollama's own `/api/chat` with the review schema as `format`, which constrains the reply
  to JSON. Ollama's Anthropic-compatible `/v1/messages` accepts the same schema but does not enforce
  it, so a local model answers there in Markdown and the panel does not render.
- `OLLAMA_HOST` sets the server, default `http://localhost:11434`. A remote host receives
  everything listed under "What leaves the machine".
- The request asks for a 32k-token context window. Ollama cuts longer input without warning.
- A local model is slow and reviews less well than `claude-opus-5-6`: a 9B model took about 2½
  minutes on an M3 Max for the demo shop. The request times out after 10 minutes.
- An unreachable server or a model Ollama does not have is reported as an error; the report is
  written without the panel and `review` exits 4.

### What leaves the machine

Without `--include-source`, `review` sends your Anthropic account the full site model (every node
and edge, with its layer and verdict), every finding's rule id, severity, file and line — never a
finding's quoted source line — the active preset's name, and the rules pack (the Site-Centric and
Atlas rules this README documents under Layers and Smells, plus any `--rules` documents). No source
code leaves the machine.

`--include-source` additionally sends the text of the `.ts` and `.js` files named in an error
finding: at most 40 files, the files with the most error findings first, then by path. Each file is
redacted before it is sent — a token- or key-shaped string becomes `[redacted]`, and the count
replaced is printed. `--rules` documents are not redacted; only `--include-source` file content is.

Before every real send, `review` prints the node, edge, finding, rules-document and source-file
counts, the source file paths (if any), how many strings were redacted (if any), and the token
count.

### Review output

The panel shows one verdict — `pass`, `warn`, or `fail` — per rule id, each citing the node ids the
model found as evidence; a plain-language summary; and up to three ranked suggested changes. A
claim that cites a node id absent from the Atlas map is dropped before rendering, and `review`
prints how many were dropped. The panel renders every value as plain text, so a rule id, node id,
or file name can never run as markup or script, and it never quotes more than one source line per
claim. The footer shows the model name, the date, and the input token count.

If the model refuses to answer, or its structured output fails schema validation, `review` writes
the normal Atlas report without the panel, prints why, and exits 4. A request timeout or any other
provider error does the same, with the same exit code. If the review input is still over
`--max-input-tokens` after dropping every green edge first, `review` sends nothing, exits 5, and
names the largest remaining part.

### Cost

Measured cost of one review of `apps/ye-olde-magic-shop`, without `--include-source`, at list
price: **pending** — a person still needs to run it once with a real credential that has API
credits, and record the result here. Until then, treat the spec's under-$0.50 target as unverified.

With `--provider ollama` the review costs nothing. On 2027-01-01, `qwen3.5:9b` on an M3 Max
reviewed the demo shop in 103 s, with about 9,190 input tokens by Ollama's count.

## Use as a saturday plugin

`saturday-atlas` answers the [`saturday` CLI](../../apps/saturday-go-cli/README.md)'s plugin
handshake, so it can be registered and run through `saturday atlas` instead of `pnpm --filter`:

```bash
pnpm --filter @orieken/saturday-atlas build
saturday plugin add packages/saturday-atlas/dist/cli.js
saturday atlas scan ../../apps/ye-olde-magic-shop --out atlas.html
```

`saturday plugin add` runs `dist/cli.js __metadata`, which prints one JSON object
(`schemaVersion`, `name: "atlas"`, `version` read from this package's own `package.json`, and a
`description`) and exits 0 — it prints nothing else. Once registered, `saturday atlas <args...>`
runs exactly as `saturday-atlas <args...>` would: the same flags, exit codes, and network
boundary documented above apply unchanged. `saturday atlas --help` is not that example: `--help`
hits a pre-existing bug in this file's own argument parsing (`parseArgs` raises
`ERR_PARSE_ARGS_UNKNOWN_OPTION` on any option it doesn't list), unrelated to plugin dispatch —
`saturday` passes `--help` through correctly either way.

## Exit codes

| Code | When |
|---|---|
| `0` | The scan or review completed: for `scan`, no finding matched `--fail-on` (or `--fail-on` was not given); for `review`, `--dry-run` printed the input, or the panel rendered successfully. |
| `1` | A finding's severity matched or exceeded `--fail-on` (`scan` only). |
| `2` | The scanned directory does not exist; `--fail-on`, `--preset`, or `--max-input-tokens` names an invalid value; `atlas.config.json` is invalid; a `--rules` file can't be read; or `init` finds a config file already in place. Writes no file. The error message names the offending field. |
| `3` | `review` found no Anthropic credential and `--dry-run` was not passed. Writes no file. |
| `4` | `review`'s provider declined to answer, its structured output failed schema validation, the request timed out, or the provider returned an error. Writes the normal Atlas report, without the review panel. |
| `5` | `review`'s input is still over `--max-input-tokens` after dropping every green edge. Writes no file and sends nothing. |

## Files and test paths

Atlas scans `.ts`, `.mjs`, `.cjs` and `.js` files under the directory you give it, and skips `.d.ts`,
`.d.mts` and `.d.cts` declaration files. It skips `node_modules`, `dist`, `build`, `.git`,
`coverage`, `reports`, `test-results` and `playwright-report` everywhere, and `downloads`, `videos`
and `screenshots` immediately under a `cypress/` directory — a top-level `videos/` with no
`cypress/` parent is not skipped.

A file is a test when its name ends in `.spec`, `.test`, `.steps`, `.cy` or `.e2e` before its
extension, or when it sits under `step_definitions/`, `features/support/` or `cypress/e2e/`,
whatever its extension. `cypress/e2e/login.cy.js` and `test/specs/checkout.e2e.ts` both count.

## Layers

A class's layer comes from its **Layer map**: `atlas.config.json`'s own `layers` rules first, then
the active **Preset**'s rules, then the default rule that places any remaining class under a test
path in the `test` layer. The first matching rule wins. A class no rule places is **unmapped**: it
gets no layer, no verdict on any edge that touches it, and no finding of its own — it only adds to
the one `unmapped-classes` info finding (see Smells below) and shows in the report's "No layer"
column. The node detail panel names the rule that placed each mapped node (or the preset default,
or `atlas.config.json`'s own rule).

A **base class** — one that two or more mapped classes in the same layer directly extend — gets no
node and no finding of its own; each subclass's node detail panel shows an `Extends: <name>` line
naming it. A base class only one subclass extends still keeps its own node. A class declared inside
a test file is never a node of its own either — it is folded into that file's test node, and a
dependency between two test nodes draws no edge and produces no finding.

A test is any file matching the test patterns above, regardless of preset.

The scanner follows `registerPage('cartPage', CartPage)` and `getPage('cartPage')` names, and site
accessors such as `site.cartPage`, so a flow or test that reaches a page through the site still
links to that page.

### Presets

Atlas ships three presets. With no `atlas.config.json` and no `--preset` flag, it picks one and
prints the reason, in this order: `saturday` if any class extends a Saturday base class; else
`playwright-fixtures` if any file calls `test.extend`; else `page-object` if any class name ends in
`Page`; else `saturday`.

| Preset | Layer comes from |
|---|---|
| `saturday` | Extending `BaseSite`, `BaseFlow`, `BasePage`, `BasePartial`, `BaseElement` or `BaseFilter`, directly or through your own base classes. Today's only behavior before this feature — unchanged. |
| `page-object` | Class name (`*Actions`, `*Flow` → flow; `*Page` → page; `*Component`, `*Section` → partial) or path (`**/pages/**` → page, `**/components/**` → partial). `*Steps` classes are not flows — they fall through to the default test-path rule. |
| `playwright-fixtures` | The same name and path rules as `page-object`, plus every `test.extend` fixture entry becomes a site-layer node. |

### atlas.config.json

Put `atlas.config.json` in the directory you scan to override auto-detection or add your own
rules. Atlas reads it as inert data: no regular expressions, no code execution, no network access.

```json
{
  "_comment": "Generated by `saturday-atlas init`. See the saturday-atlas README for the layers rule format.",
  "preset": "page-object",
  "layers": [
    { "name": "*Page", "layer": "page" }
  ]
}
```

| Key | Value |
|---|---|
| `preset` | One of `saturday`, `page-object`, `playwright-fixtures`. Optional — omit it to auto-detect. |
| `layers` | A list of layer rules, each tested before the preset's own rules. Optional. |
| `_comment` | Any string. Ignored. |

Each entry in `layers` has exactly one matcher key and a `layer`:

| Matcher | Tests against | Example |
|---|---|---|
| `extends` | A base class name anywhere in the class's own extends chain. | `{ "extends": "BasePage", "layer": "page" }` |
| `name` | The class name, as a glob. | `{ "name": "*Screen", "layer": "page" }` |
| `path` | The file's path relative to the scanned directory, as a glob. | `{ "path": "**/screens/**", "layer": "page" }` |

`layer` must be one of the six ranked layers: `site`, `flow`, `page`, `partial`, `element`,
`filter`.

`name` and `path` globs accept only `*` and `**` — no regular-expression syntax, at most 300
characters. A `path` glob must be relative: no leading `/`, no drive letter, no `..` segment.
`--preset` on the command line overrides `preset` in `atlas.config.json`, which in turn overrides
auto-detection. A `layers` rule that never matches any class in the suite prints a warning naming
the rule; a preset rule that matches nothing does not, since that is the normal case for a suite
that simply has none of that layer.

An unknown top-level key, an unknown `layers` key, an unrecognized `preset` or `layer` name, or a
`name`/`path`/`extends` value that fails the checks above makes the scan exit 2 and name the
offending field. Nothing in `atlas.config.json` is ever evaluated as code.

### saturday-atlas init

```bash
pnpm --filter @orieken/saturday-atlas atlas init ../../apps/ye-olde-magic-shop
```

Writes a starter `atlas.config.json` in the given directory: the auto-detected preset and one
example `layers` rule. Exits 2 and leaves the directory unchanged if a config file is already
there.

## Smells

| Rule | Severity | What it means |
|---|---|---|
| `wrong-direction` | error | A lower layer depends on a higher one. |
| `cycle` | error | Model classes that depend on each other in a loop. |
| `test-bypasses-model` | error | A test uses `page`, `locator(`, `getBy*(` itself. Fires only once at least one site, flow or page class is mapped. |
| `sideways` | warning | A page depends on another page. |
| `raw-locator-in-page` | warning | A page or partial builds locators inline instead of registering elements. |
| `assertion-in-model` | warning | Model code (including a partial) imports `expect` or `assert`. |
| `hard-wait` | warning | `waitForTimeout(` or `setTimeout(`. |
| `god-page` | warning | A page over 20 public members or 200 lines. Partials are not checked. |
| `unused-page` | info | A registered page that no test or flow reaches. |
| `unmapped-classes` | info | One or more classes matched no layer rule. Names the first 8. |

An edge that touches an unmapped node never gets a verdict, so `wrong-direction`, `cycle` and
`sideways` never fire on it.

## Testing the generated page

Two test commands cover different things:

- `pnpm --filter @orieken/saturday-atlas run test` runs the Vitest suite against the scanner and
  renderer source.
- `pnpm --filter @orieken/saturday-atlas run test:page` runs a Playwright suite
  (`tests/page.spec.ts`) against the real HTML page. It scans `fixtures/tangled-suite`, renders
  the atlas, opens the file from disk, and checks the page the way a user sees it: node and edge
  rendering per layer, edge colour and animation for each verdict, reduced-motion handling,
  click-to-dim, finding selection, the "Problems only" filter, and that a selector or file name
  holding literal `<script>` text renders as visible text and runs no script. It also asserts the
  page makes zero network requests when opened from a `file://` URL.

Install the bundled browser once before running `test:page`:

```bash
pnpm exec playwright install chromium
```

`playwright.config.ts` only picks up `tests/**/*.spec.ts`, so `test` and `test:page` never run
each other's files.

## Continuous integration

`build-and-test` in `.github/workflows/packages.yml` runs `test` and `test:page` on every push to
main and on every pull request.

The CI step installs the bundled browser with `--with-deps`:

```bash
pnpm exec playwright install --with-deps chromium
```

A GitHub-hosted runner starts with no browser. The `--with-deps` flag adds the OS-level libraries
the browser needs. A developer's own machine usually has these already, so the local prerequisite
above omits the flag.

After the tests pass, CI scans `apps/ye-olde-magic-shop` and uploads the result as a build
artifact named `saturday-atlas-ye-olde-magic-shop` (`atlas.html` and `atlas.json`). The scan step
carries no `--fail-on` flag: a finding appears in the artifact for review, but it does not fail
the build. `@orieken/saturday-atlas` is not yet published to npm, so it does not appear in the
workflow's publish job.
