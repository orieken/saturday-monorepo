# Delivered Features

Index of delivered features in this repository:

| Feature | Date | Status | Description |
|---|---|---|---|
| [backfill-workflow-tool-tests](./backfill-workflow-tool-tests/) | 2026-07-21 | Complete | Backfill unit tests for `saturday-mcp/internal/tools/workflow_tool.go` (100% coverage) |
| [refresh-docs-post-retrofit](./refresh-docs-post-retrofit/) | 2026-07-22 | Complete | Refresh `saturday-mcp/README.md` and `saturday-mcp/docs/architecture.md` post-retrofit |
| [mcp-expand](./mcp-expand/) | 2026-07-22 | Complete | Add framework-tooling capabilities plan (`mcp-expand-plan.md`) |
| [leaflet-local-tiles](./leaflet-local-tiles/) | 2026-11-18 | Complete | Replace the OpenStreetMap tile layer in the shop-locations map with a local in-repo image, so the view loads with no network access |
| [golden-flows](./golden-flows/) | 2026-12-30 | Complete | Register `LoginFlow` and `CheckoutFlow` on `MagicShop`, so the Site-Centric exemplar demonstrates the Flow layer |
| [atlas-presets](./atlas-presets/) | 2026-12-31 | Complete | Add a Layer map to Saturday Atlas — `atlas.config.json`, three presets (`saturday`, `page-object`, `playwright-fixtures`), preset auto-detection, `init`, and an unmapped node kind for classes no rule places |
| [saturday-cli-plugins](./saturday-cli-plugins/) | 2027-01-02 | Complete | Replace the empty `apps/saturday-go-cli` gitlink with a Go CLI (`saturday`/`sat`) that dispatches to registry- or `PATH`-discovered plugins via a `__metadata` handshake; `saturday-atlas` becomes its first plugin; adds VHS demos for every slice-1 command |
| [magic-shop-playwright-lint](./magic-shop-playwright-lint/) | 2027-01-01 | Complete | Add ESLint 9 flat-config linting with `eslint-plugin-playwright` to `ye-olde-magic-shop`, fix the 3 real rule violations in source, and add a CI lint step that fails only on errors |
| [atlas-suite-files](./atlas-suite-files/) | 2027-01-01 | Complete | Fix how Saturday Atlas reads non-Saturday suites — `.js`/`.mjs`/`.cjs` scanning, broader test-path recognition, instance-export resolution, base-class exclusion, and no edges between test nodes |
