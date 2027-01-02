Neither trigger condition is met: no `heatmap-data/` directory exists for this feature, and the only `.playwright-baselines` found belongs to an unrelated app (`apps/ye-olde-magic-shop`), not the `saturday-atlas` package this feature touches. The feature itself generates a static HTML report (`src/report/template.ts`) with no screenshot or heatmap instrumentation wired in. Per my invocation contract, I produce a minimal UNCONFIGURED report without blocking the pipeline.

# Visual QA Report: atlas-presets

**Summary**: UNCONFIGURED

## Conditional Invocation Check

- `heatmap-data/` directory: **not present** in the repository root or workspace.
- Playwright screenshot baselines (`.playwright-baselines/`, `test-results/*.png`): **none found** for `packages/saturday-atlas`. A `.playwright-baselines/` directory exists under `apps/ye-olde-magic-shop/`, but it belongs to an unrelated app and was not touched by this feature (`qa-report.md` lists only `packages/saturday-atlas/tests/*.test.ts` as files touched).

Neither precondition for analysis is met, so no heatmap or visual regression analysis was run.

## Coverage Score

N/A — no heatmap data available.

## Hotspots

N/A

## Cold Spots

N/A

## Screenshot Regression

N/A — no baselines exist for this package.

## Recommendations

- `atlas-presets` adds informational UI surface (a new "No layer" column header, a "Placed by: `<rule>`" detail-panel line, and a preset summary line) to the existing static HTML report in `packages/saturday-atlas/src/report/template.ts`, per `qa-report.md`'s Accessibility Check section. This is rendered output, not an interactive flow, so heatmap interaction-coverage instrumentation does not apply to it.
- If the team later wants visual regression coverage specifically for the generated report (e.g., to catch unintended layout shifts in the new "No layer" column or the new `unmapped` colour swatch), a Playwright screenshot baseline of the rendered report HTML would be the appropriate starting point — none exists today, so this is a forward-looking note, not a gap in current coverage.

## Notes

This report does not block the pipeline. Per this agent's conditional-invocation rule, an UNCONFIGURED result on a project that has not adopted the Saturday heatmap fixture or Playwright visual baselines for the touched package is expected, not a defect.