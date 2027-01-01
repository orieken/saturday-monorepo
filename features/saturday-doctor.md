---
type: feature
status: draft
created: 2027-01-01
requested-by: oscar
---

# Tell the user what tooling is missing (saturday doctor)

## Request

> can we put a check into our tooling to tell the user what tooling is missing and should be
> installed? should we have a small go cli tui that is our runner? it think it would let us build
> some better interal tooling

## Summary

Add a small Go command-line tool, `saturday`, whose first command is `saturday doctor`. It checks
the machine and the checkout for every tool the Saturday suites, Atlas and the factory need, and
prints what is missing with the command that fixes it. It installs nothing. A `run` command and a
TUI come in later slices, built on the same checks.

Each check below maps to a failure that has already cost a run: Docker Desktop not running
(pre-ship `ui-suite` exit 3), a Playwright browser build that does not match the pinned version, an
old `loom` binary, and `atlas review` with no credential and no local model.

## Domain Language

| Term | Meaning |
|---|---|
| Check | One thing `doctor` verifies, with an id, a status and a fix. |
| Status | `ok`, `missing`, `wrong-version`, `not-running` or `skipped`. |
| Need | Whether a check is `required` or `recommended` for a purpose. |
| Purpose | What the user wants to do: `suite` (run tests locally), `ui-suite` (the containerised UI suite), `atlas`, `review` (`atlas review`) or `factory` (loom orders). |
| Fix | The exact command or step that clears a check. Printed, never run. |

## Checks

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
| `review-provider` | `ANTHROPIC_API_KEY` is set, or an `ant` profile exists, or Ollama answers on `localhost:11434` with at least one model | review | set a key, run `ant auth login`, or `ollama pull <model>` |
| `lint-plugin` | each app's `devDependencies` holds the ESLint plugin for its driver (`eslint-plugin-playwright`, `eslint-plugin-cypress`, `eslint-plugin-wdio`) | none (recommended for suite) | `pnpm --filter <app> add -D <plugin>` |

## Acceptance Criteria

### Command line

- [ ] Given `saturday doctor` in a checkout, then print one line per check: status mark, id, the
      version found, and the fix when the status is not `ok`.
- [ ] Given `--for <purpose>`, then run only the checks that purpose needs, and mark each as
      `required` or `recommended`. With no `--for`, run every check.
- [ ] Given `--json`, then print one JSON document with `checks` (id, status, need, found,
      expected, fix) and `ok` (boolean), and no other output.
- [ ] Exit 0 when every required check is `ok`; exit 1 when a required check is not; exit 2 on a
      usage error or when the directory is not a Saturday checkout.
- [ ] Given a directory outside a checkout, then find the checkout root by walking up to the
      `pnpm-workspace.yaml` that holds `packages/saturday-core`; else exit 2 and say so.

### Safety

- [ ] `doctor` MUST NOT install, start or change anything. It prints fixes only.
- [ ] `doctor` MUST NOT print, log or write a credential's value. `review-provider` reports only
      which source it found.
- [ ] Every external command and every network call has a timeout of at most 5 s. The only network
      call is to `localhost:11434`.
- [ ] A check that times out reports `not-running` with the timeout, and the other checks still run.

### Distribution

- [ ] Build one static binary for macOS arm64, macOS amd64 and Linux amd64.
- [ ] Add a CI job that runs `go test ./...` and `saturday doctor --for atlas --json` on the runner.

## Edge Cases

- Several Node versions on PATH: report the first, as the shell would use it.
- The Playwright cache in a non-default place (`PLAYWRIGHT_BROWSERS_PATH`): check that path.
- Docker installed but the daemon stopped: `not-running`, not `missing`.
- Ollama running with no model: `missing`, with `ollama pull` as the fix.

## Non-Functional Requirements

- `saturday doctor` MUST finish in under 10 s with every check run.
- Go code follows `.claude/rules/go-conventions.md`: `cmd/saturday`, `internal/`, one `Check`
  interface, `golangci-lint` clean, table-driven tests with `testify`.
- Each check is tested with a fake command runner and a fake file system; no test needs Docker,
  Node or a network.

## Out of Scope

- `saturday run` (wrapping the UI suite, Atlas and the benchmarks) and the TUI. They are the next
  slices and reuse the check registry.
- `--fix` that runs the fixes.
- Windows.
- Publishing the binary as a release.

## Hypothesis and Target Metric

We believe a missing tool should be found before a run, not by a failed run. We will know when no
factory order parks on a tool that `doctor --for factory` or `--for ui-suite` reports.

## Trust Boundaries

`doctor` reads files in the checkout and environment variable names. It reads no file outside the
checkout except the Playwright cache directory listing. It sends nothing off the machine.

## Test Approach

- Unit: each check against fakes for found, missing, wrong version and timeout.
- Integration: `doctor --json` on the CI runner parses and names every check.

## Infrastructure and Deploy Notes

No env vars, secrets or migrations. The Go module lives in `apps/saturday-go-cli/`.

## Decisions

- The CLI is a Go module in `apps/saturday-go-cli`, not a loom subcommand or a Node script (Oscar,
  2027-01-01).

## Open Questions

- The minimum `loom` version, and where it is pinned. `.loom-manifest.json` holds the framework
  files' version (`v3.7.0`), not the binary's. The root `package.json` has no `engines` field.

- `apps/saturday-go-cli` is a submodule pointer (commit `c127b15`) with no `.gitmodules` entry, so
  its code is not in this repo. Replace it with an in-repo module, or point it at a repository?
