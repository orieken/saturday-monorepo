# Context Manifest: saturday-cli-plugins

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `.claude/factory/claims/saturday-cli-plugins.md` — The order driving this run, re-read because it is now stale-invalidating: it carries the 2027-01-01 addendum ('lets also record demos for all of the cli commands so far') plus the demo-check AC (passes when vhs is installed, skip install, no committed GIFs) the analyst must fold into a new task.
- `features/saturday-cli.md` — Pinned spec (sha256 9defe7cf0d3ca14a6849e074d1881519c3a24d51b41660233cf2d4a9c65e86ba, unchanged from the prior run) — slice 1 ACs the analyst must still satisfy, plus the only spec text about demos: the Slices table's 'Later' row naming Charm's VHS tape files and the record-demo skill. Note for the analyst: the order's phrase 'Demos (slice 1)' names no matching subsection under 'Acceptance Criteria: plugins (slice 1)' in this file — the demo requirement comes from the order's addendum, not from a spec section of that name, and that mismatch is worth stating explicitly rather than inventing a section to match it.
- `.claude/feature-workspace/saturday-cli-plugins/analysis.md` — The prior analysis.md, marked SPEC_CHANGED/stale by the executor. It contains no mention of 'demo' anywhere (grepped) — everything else in it (dispatch, registry, metadata, safety, module/distribution tasks) predates the addendum and is very likely still correct. Load it as the baseline to extend with a demo-recording task rather than re-deriving the whole task breakdown from zero.
- `docs/recording-demos.md` — The one existing source of truth for demo conventions in this repo (explicitly in the order's scope paths): credential-safety rule, where recorded media may be committed, GIF size ceiling, and the 'Measured' results table format — whatever the analyst specs for Go CLI demos must follow this page's rules or say why not.
- `.claude/skills/record-demo/SKILL.md` — The only existing 'record-demo' skill the spec's Slices table names. It is entirely scoped to packages/saturday-atlas (asciinema/agg/Playwright) and never mentions VHS or a Go binary — the analyst needs this to decide explicitly whether the new Go-CLI VHS demos extend this skill or need their own path, rather than assuming reuse that doesn't exist yet.
- `apps/saturday-go-cli/Makefile` — Already-built build/install/test/lint targets from two rejected-but-substantial developer attempts (~2000 lines under internal/, rejected on stage-payload-schema and a false deletion claim, not on code substance). The order's new AC requires a `demo-check` target added here; the analyst needs the current target set to scope that addition without redescribing build/install/test/lint, which already exist.
- `apps/saturday-go-cli/cmd/saturday/main.go` — The already-implemented entrypoint — shows the actual command surface (help, version, plugin add/list/remove, the doctor-not-available-yet stub) that 'all of the cli commands so far' in the addendum refers to, which is what the demo task needs to enumerate.
- `apps/saturday-go-cli/internal/dispatch/help.go` — The most precise existing listing of built-in commands plugins appear alongside in `saturday help` — cross-check against main.go for the exact command list the demo task must cover.
- `.github/workflows/packages.yml` — Grepped directly: no `go-cli` job exists yet, so the spec's CI AC (new job, SHA-pinned actions, approval gate #7) is still unmet and this file is still needed to scope that task — unrelated to the demo addendum but still open from the original slice-1 AC list.

## Token Budget

- **Status**: OK — ~14768 tokens, 12.3% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `.claude/factory/claims/saturday-cli-plugins.md` | 2546 | 636 |
| `features/saturday-cli.md` | 14058 | 3514 |
| `.claude/feature-workspace/saturday-cli-plugins/analysis.md` | 20802 | 5200 |
| `docs/recording-demos.md` | 3796 | 949 |
| `.claude/skills/record-demo/SKILL.md` | 4907 | 1226 |
| `apps/saturday-go-cli/Makefile` | 1008 | 252 |
| `apps/saturday-go-cli/cmd/saturday/main.go` | 5032 | 1258 |
| `apps/saturday-go-cli/internal/dispatch/help.go` | 483 | 120 |
| `.github/workflows/packages.yml` | 6453 | 1613 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `apps/console/go.mod, apps/console/cmd/server/main.go — pinned last run as the module/cmd-layout pattern to imitate; now superseded, since apps/saturday-go-cli already has its own go.mod and cmd/saturday/main.go built and on disk from the rejected developer attempts.`
- `apps/saturday-go-cli/go.mod — checked directly rather than pinned: declares `go 1.26.0` with `charm.land/fang/v2 v2.1.0` and `charm.land/lipgloss/v2 v2.1.2` already present, so the spec's Module/distribution version AC already appears satisfied and needs no further analysis-stage attention.`
- `packages/saturday-atlas/src/cli.ts, packages/saturday-atlas/tests/cli.test.ts, packages/saturday-atlas/README.md — checked directly rather than pinned: `__metadata` handling, its vitest test, and its README registration instructions are all already present (grepped), and none of them relate to the one new requirement (demo recording) this pass exists to scope.`
- `mcp__loom__impact / mcp__loom__dependents_of / mcp__loom__find_files — not registered this session (ToolSearch found no matching tool); blast radius is omitted rather than hand-written, per instruction not to fabricate a graph answer when the graph tools are unavailable.`
- `No KI or ADR corpus exists in this repo (no shared/knowledge/, .claude/knowledge/, or docs/adrs/ at the root) — knowledgeItems and adrs are empty because none exist, not because any were skipped.`
- `Prior deliveries in this bounded context: grepped every docs/features/*/analysis.md for 'Owning Context' (case-insensitive). The only match is docs/features/saturday-cli-plugins/analysis.md itself — an in-flight mirror of this same feature's own workspace artifact (byte-identical, Owning Context 'Saturday CLI (Plugin Runtime)'), not a separate prior delivery. No retrospective.md exists anywhere under docs/features/, so there is no recency-independent lesson to surface from a genuinely distinct feature.`
- `state/developer.rejected.json — not pinned: both rejections were stage-contract failures (an unknown 'reasoning' field; a false claim of deleting a file that was never there), not defects in the ~2000 lines of Go already written under apps/saturday-go-cli/internal/ — the analyst should treat that implementation as close to done for slice 1 and scope new work around the demo addendum, not redesign dispatch/registry/metadata from scratch.`
