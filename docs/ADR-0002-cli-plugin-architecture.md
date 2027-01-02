
# ADR-0002 — Saturday CLI Plugin Architecture

## Decision
Implement `saturday` (and its alias `sat`) in Go as a thin dispatcher, modeled on
`git <verb>`/`git-<verb>`, rather than one monolithic CLI. An unrecognized subcommand runs
`saturday-<name>`, found first in a registry (`~/.saturday/plugins.json`, overridable with
`SATURDAY_HOME`) and then on `PATH`, with stdio connected and the exit code mirrored. A plugin
registers itself by answering `<path> __metadata` with a small, versioned JSON object
(`schemaVersion`, `name`, `version`, `description`) on stdout. Existing Node-based tools, such as
`@orieken/saturday-atlas`, become plugins by answering that handshake — they are not rewritten.

## Status
Accepted — 2027-01-02

## Context
[ADR-0001](./ADR-0001-cli-language.md) chose TypeScript/Node for the initial CLI, for tight
Playwright integration and fast iteration, and named a static, single-binary distribution as a
reason to revisit that choice later — either bundle Node with `pkg`/`nexe`, or "re-implement the
CLI in Go, calling the same exporter package over a stable protocol/contract."

That need arrived: a single static binary a developer can install once, that can still run every
existing Node-based Saturday tool. Bundling Node (`pkg`/`nexe`) keeps one language but ships a
large binary per tool and does not give tools a shared way to register themselves. A full Go
rewrite of every existing tool (`saturday-atlas`, the k6 exporter tasks in `saturday-node-cli`)
would duplicate working, tested code for no behavioral gain.

## Consequences
- `saturday` itself ships as three small, dependency-free static binaries (`CGO_ENABLED=0`); every
  other Saturday tool stays in whatever language it already uses and becomes reachable through
  `saturday <name>` by implementing one handshake, not by being rewritten. This is the "stable
  protocol/contract" ADR-0001 anticipated — the protocol is the `__metadata` JSON handshake plus
  the `stdio`-passthrough/exit-code-mirroring dispatch contract, not a shared Go package.
- A plugin's `__metadata` response is untrusted input: `saturday` validates `schemaVersion` and
  `name` strictly, reads at most 64 KiB under a 2-second timeout so a hung or oversized handshake
  can't block or exhaust `saturday`, and strips control characters from `version`/`description`
  before printing them, so a malicious plugin can't spoof terminal output through `help` or
  `plugin list`. None of these limits apply to a command the user actually dispatches — only to
  the handshake `saturday` makes for itself.
- A new tool joins the CLI surface by adding a `__metadata` case to its own entry point (see
  `packages/saturday-atlas/src/cli.ts`) and running `saturday plugin add`, not by learning Go or
  waiting on this repository's CLI maintainers.
- This is slice 1: `doctor`, a TUI, `--fix`, and network-based plugin installs are out of scope
  and may change this contract (for example, the currently-opaque `checks` field) when they land.
- ADR-0001 is not superseded: the TypeScript/Node tools it chose for stay in Node, and a developer
  without `saturday` installed can still run them directly (`pnpm --filter ... run ...`). This ADR
  only adds the Go dispatcher in front of them.
