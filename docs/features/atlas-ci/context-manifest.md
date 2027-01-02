# Context Manifest: atlas-ci

## Scope

- **Tier**: analyst
- **Built for**: analyst

## Pinned Files

- `.github/workflows/packages.yml` — The file this task modifies. build-and-test currently has no test step for @orieken/saturday-atlas, no playwright install step, and no permissions: block; publish currently lists every package to release and must stay without saturday-atlas, per claim scope.
- `.github/workflows/playwright-update.yml` — Only in-repo precedent for the claim's 'new action steps pin to a commit SHA' and 'explicit permissions: block' criteria — shows actions/checkout, pnpm/action-setup and actions/setup-node each pinned to a full SHA with a version comment, plus workflow- and job-level permissions:. No existing workflow in this repo uses actions/upload-artifact, so this is the closest style match the developer has to follow.
- `packages/saturday-atlas/README.md` — The doc file this task modifies (claim scope). Already documents 'pnpm exec playwright install chromium' as a local prerequisite and the exact scan invocation against apps/ye-olde-magic-shop — the CI job's new steps must match or explicitly extend this documented contract (claim says --with-deps chromium, one word more than README's current command).
- `packages/saturday-atlas/package.json` — Confirms the two script names the CI step must run: 'test' (vitest) and 'test:page' (playwright test) — the claim's 'and the page test' wording maps directly to test:page.
- `packages/saturday-atlas/playwright.config.ts` — Confirms test:page uses only the bundled Chromium project with no webServer (file:// based), so CI needs 'playwright install --with-deps chromium' and nothing more — no other browser or server to provision.
- `features/saturday-atlas.md` — Full parent spec (sha256 verified 14c75ec55fa9feefd5e9d6bf055b58832e534c26d384ea0b24b3d8ece8e87774, unchanged, per the claim's pin). The 'Infrastructure and Deploy Notes' section is the direct source of this claim's acceptance criteria; 'Out of Scope' item 6 and the publish-job table confirm the package must stay out of the npm publish job; 'Trust Boundaries' confirms no secrets/env vars are introduced by this slice.
- `docs/features/atlas-page-test/analysis.md` — Prior delivery in the same bounded context (Owning Context: 'Site Model Graph (Saturday Atlas)'). Line 163 explicitly states 'No change is made to any CI workflow file (deferred to atlas-ci)' — this is that deferred work. No retrospective.md exists for this slice, so no retrospective lessons to surface.
- `docs/features/atlas-type-resolver/analysis.md` — Prior delivery in the same bounded context. Line 71 explicitly defers 'CI wiring of saturday-atlas into .github/workflows/packages.yml' to atlas-ci (this feature), and line 65 notes the <5s scan-time requirement has 'no CI timing gate... since CI wiring is slice 3's scope' — both bear directly on what this stage must now decide. No retrospective.md exists for this slice either.

## Token Budget

- **Status**: OK — ~15323 tokens, 12.8% of the analyst tier budget (120000 tokens)
- Measured by loom from the files above (bytes ÷ 4), not estimated by an agent.

| File | Bytes | ~Tokens |
|---|---:|---:|
| `.github/workflows/packages.yml` | 5598 | 1399 |
| `.github/workflows/playwright-update.yml` | 4383 | 1095 |
| `packages/saturday-atlas/README.md` | 4361 | 1090 |
| `packages/saturday-atlas/package.json` | 1126 | 281 |
| `packages/saturday-atlas/playwright.config.ts` | 1150 | 287 |
| `features/saturday-atlas.md` | 12274 | 3068 |
| `docs/features/atlas-page-test/analysis.md` | 15795 | 3948 |
| `docs/features/atlas-type-resolver/analysis.md` | 16623 | 4155 |

## Knowledge Items

None

## ADRs

None

## Pruned

- `shared/knowledge/, .claude/knowledge/, docs/adrs/ — none of these directories exist in this repo; no KI or ADR corpus to search (confirmed by ls, same as the atlas-page-test manifest's own finding).`
- `DOMAIN_DICTIONARY.md — not re-pinned; the atlas-page-test context-manifest.md already confirmed Section 8 registers Site Model, Layer, Dependency/Edge, Verdict, Smell, Finding and Atlas, satisfying the bounded-context mapping step without reloading the whole file.`
- `packages/saturday-atlas/src/** (scanner, renderer, domain, cli internals) and packages/saturday-atlas/tests/*.test.ts, tests/page.spec.ts — this task only wires already-delivered, already-tested commands into CI; it changes no scanner, renderer, or test-file behavior, so the implementation internals are out of scope for this stage.`
- `packages/saturday-atlas/fixtures/tangled-suite/** — a scan input used by the package's own tests; this task scans apps/ye-olde-magic-shop in CI, not the fixture, and does not touch fixture content.`
- `apps/ye-olde-magic-shop/** — the CI job treats it as an opaque scan target per the README's documented invocation; no change to the app itself is in scope or in the claim's path allowlist.`
- `.github/workflows/saturday-mcp-release.yml — also has a permissions: block, but playwright-update.yml is the stronger precedent because it additionally demonstrates the SHA-pinning convention the claim specifically requires for new steps.`
- `docs/features/reagent-map-globe/devops-engineer.md — matched a text search for 'packages.yml' but belongs to a different bounded context (Expedition Planning, apps/ye-olde-magic-shop frontend), excluded per the bounded-context exclusion rule.`
- `No loom MCP graph server is registered in this session (no mcp__loom__* tools available) — blastRadius is omitted rather than fabricated; pinning above was done by direct inspection of the workflow file, package scripts, and prior same-bounded-context deliveries.`
