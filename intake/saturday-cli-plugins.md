---
intake: 1
id: saturday-cli-plugins
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2027-01-01
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: []
budget:
  max-attempts: 2
  max-usd: 40
  max-hours: 3
scope:
  paths: [apps/saturday-go-cli/**, packages/saturday-atlas/**, .github/workflows/packages.yml, docs/features/saturday-cli-plugins/**]
---

# Replace the empty CLI folder with the saturday plugin CLI

## Request

> replace the empty cli folder with the saturday wrapper cli with the functionality to register and find staturday cli binaries

Slice 1 of the Saturday CLI.

## Spec (pinned)

The slice 1 sections of `features/saturday-cli.md` (sha256 `9defe7cf0d3ca14a6849e074d1881519c3a24d51b41660233cf2d4a9c65e86ba`): Acceptance Criteria: plugins (slice 1), with Dispatch, Registry, Metadata, Safety (slice 1) and Module and distribution (slice 1), plus Edge Cases, Non-Functional Requirements, Test Approach, Trust Boundaries and Decisions as they apply to slice 1. If that file's digest differs, stop: the spec changed after this order was written. Do not build `doctor` or any slice 2 section, except the `doctor is not available yet` stub.

## Summary

Remove the empty `apps/saturday-go-cli` submodule pointer and add a Go module there. It builds `saturday` (and `sat`). `saturday <name>` runs `saturday-<name>` from `~/.saturday/plugins.json` or PATH. `saturday plugin add/list/remove` registers and finds plugin binaries through a `__metadata` handshake, which `saturday-atlas` answers.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned slice 1 sections.
- [ ] `git ls-files -s apps/saturday-go-cli` shows no mode `160000` entry.
- [ ] `go test ./...` and `golangci-lint run` pass in `apps/saturday-go-cli`; no test needs Node, Docker or a network.
- [ ] Given a temporary `SATURDAY_HOME`, `saturday plugin add packages/saturday-atlas/dist/cli.js` then `saturday atlas --help` runs Atlas; shown in the QA report.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] Atlas changes add no dependency; the `pnpm-lock.yaml` stays unchanged.
- [ ] The new `go-cli` CI job waits for approval gate #7.
