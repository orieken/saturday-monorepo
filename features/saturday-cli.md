---
type: feature
status: draft
created: 2027-01-01
requested-by: oscar
---

# One `saturday` command that plugins extend, starting with doctor (Saturday CLI)

## Request

> can we put a check into our tooling to tell the user what tooling is missing and should be
> installed? should we have a small go cli tui that is our runner? it think it would let us build
> some better interal tooling

> should it be saturday(sat) atlas as a sub command? the idea of the saturday cli was to make it a
> binary execution module like docker or git and have our saturday plugins just register their own
> binaries and they would be picked up by the saturday cli if it existed maybe in a .saturday folder
> in the home directory have the json with the registered binaries or something

## Summary

Add a small Go binary, `saturday` (also installed as `sat`). It owns almost no features itself. A
subcommand it does not know runs a plugin binary, the way `git foo` runs `git-foo`: `saturday atlas
scan` runs `saturday-atlas scan`. Plugins are found on PATH or in `~/.saturday/plugins.json`. Each
plugin describes itself through a metadata handshake, so `saturday help` lists it and `saturday
doctor` runs the checks it declares. The first built-in command is `doctor`: it prints which tools
are missing and the command that fixes each. It installs nothing. A `run` command and a TUI come in
later slices, built on the same plugin and check registry.

## Domain Language

| Term | Meaning |
|---|---|
| Plugin | An executable named `saturday-<name>` that `saturday <name>` runs. |
| Registry | `~/.saturday/plugins.json`: plugins the user added that are not on PATH. |
| Metadata | The JSON a plugin prints for `saturday-<name> __metadata`. |
| Check | One thing `doctor` verifies, with an id, a status and a fix. |
| Status | `ok`, `missing`, `wrong-version`, `not-running` or `skipped`. |
| Need | Whether a check is `required` or `recommended` for a purpose. |
| Purpose | What the user wants to do: `suite`, `ui-suite`, `factory`, or one a plugin declares (`atlas`, `review`). |
| Fix | The exact command or step that clears a check. Printed, never run. |

## Slices

| Slice | Covers |
|---|---|
| 1. `saturday-cli-plugins` | The binary, `sat`, plugin discovery, the registry, `plugin add/list/remove`, metadata, `help`, `version`, and the `__metadata` handshake in `saturday-atlas`. |
| 2. `saturday-doctor` | `doctor`, the core checks, and plugin-declared checks, with Atlas declaring its own. |
| Later | `run` and the TUI, ending with a recorded demo of the CLI and TUI (terminal recording and GIF, made with Charm's VHS tape files and the repo's `record-demo` skill, no credential in the output). |

## Acceptance Criteria: plugins (slice 1)

### Dispatch

- [ ] Given `saturday <name> [args...]` where `<name>` is not a built-in command, then run the
      plugin `saturday-<name>` with `[args...]`, connect stdin, stdout and stderr, and exit with
      its exit code.
- [ ] Look for a plugin in the registry first, then on PATH. The first match wins.
- [ ] Given no plugin for `<name>`, then exit 2 and print the installed plugins and
      `saturday plugin add`.
- [ ] A plugin MUST NOT replace a built-in command (`help`, `version`, `plugin`, `doctor`, later
      `run`). Warn once when one tries.
- [ ] Installing the binary as `sat` MUST behave exactly as `saturday`.

### Registry

- [ ] `saturday plugin add <path>` runs `<path> __metadata`, validates it, and writes an entry
      `{name, path, version, addedAt}` to `~/.saturday/plugins.json`. `SATURDAY_HOME` overrides
      `~/.saturday`.
- [ ] Given a path that is not executable, or metadata that is missing or invalid, then exit 2 and
      write nothing.
- [ ] `saturday plugin list` prints every plugin with its source (`registry` or `PATH`), version and
      description. `--json` prints the same as JSON.
- [ ] `saturday plugin remove <name>` removes the registry entry only.
- [ ] Given a registry entry whose path no longer exists, then `plugin list` marks it `missing` and
      dispatch exits 2 with that message.

### Metadata

- [ ] A plugin answers `saturday-<name> __metadata` with JSON: `schemaVersion` (1), `name`,
      `version`, `description`, and optional `checks` (see Plugin checks).
- [ ] `saturday help` lists built-in commands and every plugin's description. A plugin that does
      not answer `__metadata` within 2 s is listed as `no metadata` and still dispatches.
- [ ] `saturday-atlas` answers `__metadata` with its name, version and description.

## Acceptance Criteria: doctor (slice 2)

### Core checks

| Id | Verifies | Required for | Fix printed |
| --- | --- | --- | --- |
| `node` | `node` is on PATH and is at least the major version `packages.yml` CI uses (20 today) | suite, ui-suite, atlas, review | install Node from nodejs.org, or the version manager in use |
| `pnpm` | `pnpm` matches `packageManager` and `PNPM_VERSION` in `containers/saturday-runner/versions.lock` | suite, atlas, review | `corepack enable && corepack prepare pnpm@<version> --activate` |
| `deps` | `node_modules` exists and is newer than `pnpm-lock.yaml` | suite, atlas, review | `pnpm install` |
| `playwright-browsers` | the Chromium build that `PLAYWRIGHT_VERSION` needs is in the Playwright cache | suite | `pnpm exec playwright install chromium` |
| `docker` | the `docker` CLI exists and `docker info` answers within 5 s | ui-suite | start Docker Desktop, or install it |
| `disk` | at least 10 GB free on the checkout's volume | ui-suite | free space; names the Playwright cache and Docker as the usual causes |
| `go` | `go` 1.22 or later | factory | install Go from go.dev |
| `loom` | `loom` is on PATH and answers `loom --version`; the minimum version is an open question | factory | `go install ./cmd/loom` in the loom checkout |


### Plugin checks

- [ ] A plugin's metadata MAY declare `checks`, each with `id`, `purpose`, `need`, a `probe` and a
      `fix`. A probe is one of: `command` (an executable on PATH, with an optional minimum version
      from `--version`), `env` (one of several variable names is set; the value is never read),
      `http-local` (a `localhost` URL answers within 2 s), or `file` (a path relative to the
      checkout exists).
- [ ] `doctor` runs plugin checks with the core checks. A plugin cannot declare a probe that runs
      its own code.
- [ ] `saturday-atlas` declares `review-provider` (purpose `review`: `ANTHROPIC_API_KEY`, an `ant`
      profile, or Ollama on `localhost:11434`) and `lint-plugin` (purpose `suite`, recommended:
      the ESLint plugin for each app's driver).

### Command line

- [ ] Given `saturday doctor` in a checkout, then print one line per check: status mark, id, where
      it came from (`core` or the plugin's name), the version found, and the fix when the status is
      not `ok`.
- [ ] Given `--for <purpose>`, then run only the checks for that purpose, and mark each as
      `required` or `recommended`. With no `--for`, run every check.
- [ ] Given `--json`, then print one JSON document with `checks` (id, source, status, need, found,
      expected, fix) and `ok` (boolean), and no other output.
- [ ] Exit 0 when every required check is `ok`; exit 1 when a required check is not; exit 2 on a
      usage error or when no checkout is found.
- [ ] Find the checkout root by walking up to the `pnpm-workspace.yaml` that holds
      `packages/saturday-core`. Outside a checkout, run only the checks that need none.

### Safety

- [ ] `saturday` runs only plugins on PATH or in the registry. It never scans other folders.
- [ ] `doctor` MUST NOT install, start or change anything. It prints fixes only.
- [ ] Nothing prints, logs or writes a credential's value.
- [ ] Every external command and network call has a timeout of at most 5 s. The only network calls
      are to `localhost`.

### Distribution

- [ ] Build one static binary for macOS arm64, macOS amd64 and Linux amd64. `make install` puts
      `saturday` on PATH and a `sat` link beside it.
- [ ] Add a CI job that runs `go test ./...` and `golangci-lint`.

## Edge Cases

- Two plugins with one name, in the registry and on PATH: the registry wins, and `plugin list`
  shows both.
- A plugin prints metadata with an unknown `schemaVersion`: list it as `incompatible`; it still
  dispatches.
- Several Node versions on PATH: report the first, as the shell would use it.
- `PLAYWRIGHT_BROWSERS_PATH` set: check that path.
- Docker installed but the daemon stopped: `not-running`, not `missing`.

## Non-Functional Requirements

- Dispatch MUST add less than 50 ms before the plugin starts. It reads metadata only for `help`,
  `plugin` and `doctor`.
- `saturday doctor` MUST finish in under 10 s.
- The CLI uses the Charm stack, v2 module paths, pinned in `go.mod`: `fang` (over Cobra) for
  commands, help and errors; `lipgloss` for `doctor` and `plugin list` output, with plain text when
  stdout is not a terminal or `NO_COLOR` is set; `bubbletea`, `bubbles` and `huh` for the TUI
  slice. Versions checked 2027-01-01: fang v2.1.0, lipgloss v2.1.2, bubbletea v2.5.0, bubbles
  v2.2.2, huh v2.0.3.
- Go code follows `.claude/rules/go-conventions.md`: `cmd/saturday`, `internal/`, table-driven
  tests with `testify`, `golangci-lint` clean. Each check and the dispatcher are tested with fakes;
  no test needs Docker, Node or a network.

## Out of Scope

- `saturday run` and the TUI.
- `--fix` that runs the fixes.
- Installing or updating plugins from a network source.
- Windows.
- Publishing releases.

## Hypothesis and Target Metric

We believe one entry point that plugins extend gives Saturday one place to run, check and later
browse its tools. We will know when no factory order parks on a tool that `saturday doctor --for
factory` or `--for ui-suite` reports missing.

## Trust Boundaries

The registry and every plugin's metadata are untrusted input: parse them as data and validate the
schema. `saturday` runs only what the user put on PATH or added. Probes read variable names, not
values. Nothing leaves the machine.

## Infrastructure and Deploy Notes

No env vars except the optional `SATURDAY_HOME`. No secrets or migrations. The Go module lives in
`apps/saturday-go-cli/`.

## Decisions

- The CLI is a Go module in `apps/saturday-go-cli`, not a loom subcommand or a Node script (Oscar,
  2027-01-01).
- The Go CLI uses the Charm stack (Oscar, 2027-01-01).
- Plugins are separate `saturday-<name>` binaries found on PATH or in `~/.saturday/plugins.json`,
  and `sat` is an alias (Oscar, 2027-01-01).

## Open Questions

- `apps/saturday-go-cli` is a submodule pointer (commit `c127b15`) with no `.gitmodules` entry, so
  its code is not in this repo. Replace it with an in-repo module, or point it at a repository?
- The minimum `loom` version, and where it is pinned. `.loom-manifest.json` holds the framework
  files' version (`v3.7.0`), not the binary's.
