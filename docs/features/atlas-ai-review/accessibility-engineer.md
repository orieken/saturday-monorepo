# Accessibility Report: atlas-ai-review

```yaml
feature: "atlas-ai-review"
reviewed_files:
  - packages/saturday-atlas/src/report/template.ts
  - packages/saturday-atlas/src/report/render.ts
reviewed_against:
  - .claude/feature-workspace/atlas-ai-review/analysis.md
  - .claude/feature-workspace/atlas-ai-review/implementation-notes.md
status: "PASS — one fix applied"
```

## Scope

This feature's only UI surface is the new `<section id="review">` ("AI review") block added to the
existing self-contained atlas HTML report (`report/template.ts`, `report/render.ts`) and the
`renderReview()` script that populates it. The pre-existing map/panel markup (`#stage`, `#map`,
`aside#panel`, the `.tools` controls, the legend) was not modified by this feature and is out of
scope for this review — it was reviewed under an earlier delivery.

I read `analysis.md` and `implementation-notes.md`, then read the actual diff in `template.ts` and
`render.ts` directly (not just the notes) to verify markup, not claims about markup.

## Semantic HTML

- The AI review block uses `<section>`, `<h2>`, `<h3>`, `<ul>`, `<ol>`, `<li>`, and `<p>` —
  no `div`-soup. The "Suggested changes" list correctly uses `<ol>` (the changes are ranked, so
  ordering is meaningful), while "Rule verdicts" correctly uses `<ul>` (no inherent order).
- Heading hierarchy is correct and matches the rest of the document: `<h1>` in the page header,
  `<h2 id="reviewHeading">AI review</h2>` one level below it, and two `<h3>` subheadings
  ("Rule verdicts", "Suggested changes") nested under that `<h2>`. No skipped levels.
- No interactive elements were added in this block (no buttons/links/inputs), so there is nothing
  here that needed a `<button>`/`<a>` substitution for a `<div onclick>` pattern.

## Accessibility (WCAG)

- **Status is never color-only.** Each verdict `<li>` renders `ruleId: status` as visible text
  (`b.appendChild(html('b', '', v.ruleId + ': ' + v.status))`) before the `border-left` color is
  applied by the `.verdict.pass/.warn/.fail` CSS classes. A screen reader or a user who cannot
  perceive the border color still gets the verdict from the text. Satisfies WCAG 1.4.1 (Use of
  Color).
- **Fixed:** `<section id="review">` had `aria-live="polite"` but no accessible name. A `<section>`
  only computes to the ARIA `region` landmark role when it has an accessible name (via
  `aria-label`/`aria-labelledby`); without one it was a generic, unnamed container that landmark
  navigation (screen reader users jumping between regions) would skip entirely, leaving heading
  navigation as the only way to discover the new content. I added `id="reviewHeading"` to the
  `<h2>` and `aria-labelledby="reviewHeading"` to the `<section>`, promoting it to a properly named
  `region` landmark titled "AI review".
- `aria-live="polite"` on this section mirrors the existing `aside#panel aria-live="polite"`
  convention already established elsewhere in this same template (not introduced by this feature).
  I left it as-is for consistency with that established pattern rather than changing it
  unilaterally; noting it here only as an observation, not a finding: because `renderReview()` runs
  synchronously during initial page load (`renderHeader(); renderOverview(); draw(); bindControls();
  fit(); renderReview();`), a screen reader may announce the AI review content immediately on load,
  same as it already does for the findings panel. If this is ever revisited, it should be revisited
  for both sections together, not just the new one.
- No new `aria-hidden`, `aria-expanded`, or other ARIA state attributes were needed — this block has
  no collapsible or toggled state.

## Keyboard Navigation

- No new interactive elements were introduced in this block (the verdicts, changes, and footer are
  all static text once rendered), so there is nothing here that requires tab-stop or
  `:focus-visible` verification. The pre-existing `:focus-visible` rule
  (`button:focus-visible,input:focus-visible,.node:focus-visible{outline:3px solid var(--info);...}`)
  was already in place and is untouched.

## Fixes Applied

| File | Change | Reason |
|---|---|---|
| `packages/saturday-atlas/src/report/template.ts` | Added `id="reviewHeading"` to the `<h2>AI review</h2>` and `aria-labelledby="reviewHeading"` to `<section id="review">` | Gives the new section a named `region` landmark so it is discoverable via landmark navigation, not just heading navigation |

## Escalations

None. No component in this diff requires a fundamental redesign to be accessible.

## Checklist

- [x] Semantic HTML used throughout (`section`, `h2`/`h3`, `ul`/`ol`, `p`) — no `div`-soup
- [x] No `onClick`/`onKeyup` on non-interactive elements
- [x] Status/severity conveyed by text, not color alone
- [x] Heading hierarchy correct, no skipped levels
- [x] New region has an accessible name (fixed)
- [x] No new interactive elements requiring keyboard/focus handling
- [x] `lang`, `viewport`, and document structure unaffected