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
  paths: [apps/saturday-go-cli/**, packages/saturday-atlas/**, .github/workflows/packages.yml, docs/recording-demos.md, docs/features/saturday-cli-plugins/**]
---

# Replace the empty CLI folder with the saturday plugin CLI

## Request

> replace the empty cli folder with the saturday wrapper cli with the functionality to register and find staturday cli binaries

Slice 1 of the Saturday CLI.

## Spec (pinned)

The slice 1 sections of `features/saturday-cli.md` (sha256 `3c2ea00b3e2886d1695181256383370291eb0257052fdb33690074b6f31f0f66`): Acceptance Criteria: plugins (slice 1), with Dispatch, Registry, Metadata, Safety (slice 1), Module and distribution (slice 1) and Demos (slice 1), plus Edge Cases, Non-Functional Requirements, Test Approach, Trust Boundaries and Decisions as they apply to slice 1. If that file's digest differs, stop: the spec changed after this order was written. Do not build `doctor` or any slice 2 section, except the `doctor is not available yet` stub.

## Summary

Remove the empty `apps/saturday-go-cli` submodule pointer and add a Go module there. It builds `saturday` (and `sat`). `saturday <name>` runs `saturday-<name>` from `~/.saturday/plugins.json` or PATH. `saturday plugin add/list/remove` registers and finds plugin binaries through a `__metadata` handshake, which `saturday-atlas` answers.

## Acceptance Criteria

- [ ] Every acceptance criterion in the pinned slice 1 sections.
- [ ] `git ls-files -s apps/saturday-go-cli` shows no mode `160000` entry.
- [ ] `go test ./...` and `golangci-lint run` pass in `apps/saturday-go-cli`; no test needs Node, Docker or a network.
- [ ] Given a temporary `SATURDAY_HOME`, `saturday plugin add packages/saturday-atlas/dist/cli.js` then `saturday atlas --help` runs Atlas; shown in the QA report.
- [ ] Cyclomatic complexity < 7 per function and ≥ 85% coverage on changed lines.
- [ ] Atlas changes add no dependency; the `pnpm-lock.yaml` stays unchanged.
- [ ] `make demo-check` passes when `vhs` is installed. If `vhs` is missing on the machine, say so in the QA report; do not install it. Do not commit GIFs.
- [ ] The new `go-cli` CI job waits for approval gate #7.

## Request (added 2027-01-01)

> lets also record demos for all of the cli commands so far
