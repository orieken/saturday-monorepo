---
feature: "atlas-page-test"
bounded_context: "Site Model Graph (Saturday Atlas)"
domain_terms: ["Atlas", "AtlasNode", "AtlasEdge", "Finding"]
files_touched: []
issue_refs: ["intake/atlas-page-test", "features/saturday-atlas.md"]
linked_adrs: []
linked_kis: []
---

# Accessibility Report: atlas-page-test

## Overall Status

**APPROVED — no UI, markup, or CSS change in scope**

## Scope Reviewed

This slice's `files_touched` (per `implementation-notes.md`) are `packages/saturday-atlas/tests/render.test.ts` and `packages/saturday-atlas/tests/page.spec.ts`, plus `playwright.config.ts`, `package.json`, and a one-line fixture addition in `fixtures/tangled-suite/lib/site/checkout.page.ts`. None of these are HTML, CSS, JSX/TSX, or UI component code — they are test infrastructure and test-fixture data. The fixture addition (`registerElement('scriptProbe', PriceTag, '[data-testid="<script>alert(1)</script>"]')`) is a synthetic selector string used to prove an existing escaping control, not markup rendered to an end user.

The page under test, `packages/saturday-atlas/src/report/template.ts` and `render.ts`, is unchanged by this slice. Per `analysis.md`'s Out of Scope list, redesigning the page's behavior or DOM structure is explicitly excluded from this slice; the developer's task list only permits changing `template.ts`/`render.ts` where a specific Page acceptance criterion is found to fail, and the developer's notes confirm no such change was needed.

Because there is no new or modified markup in this slice, there is nothing for this review to fix. I read `template.ts` anyway, since it is the page the new Playwright suite exercises, to confirm the suite isn't certifying a page with latent accessibility defects.

## Semantic HTML Review

No violations found in the reviewed (pre-existing, unchanged) template. Interactive controls use native elements throughout: `<button>` for zoom/fit/finding/back actions, `<label>` wrapping each `<input type="checkbox">` and the `<input type="search">`, and `<input>` for the filter checkboxes. The `.deps button { all:unset; ... }` rule restyles a button to look like a link but keeps the underlying `<button>` element, so native keyboard/focus/activation behavior is preserved — this is the correct approach, not div-soup with a click handler bolted on.

## Accessibility (WCAG) Review

No violations found in the reviewed template that this slice introduces or that are in scope to fix. Observations on the pre-existing page, for the record:

- Every icon-only `<button>` (`zoomIn`, `zoomOut`, `fit`) carries both `title` and a matching `aria-label` — correctly labeled for assistive technology.
- The `<svg id="map">` carries `role="img"` with `aria-label="Dependency map of the site model"`, and `<aside id="panel" aria-live="polite">` announces panel content changes (node/finding selection) to screen reader users.
- Each SVG node group (`nodeShape()`) carries `role="button"`, `tabindex="0"`, and an `aria-label` combining kind and name (e.g. `"page CartPage"`) — exercised directly by this slice's new Playwright assertions (e.g. `[aria-label="page CartPage"]`).
- **Non-blocking observation (pre-existing, out of scope for this slice):** `.legend` is marked `aria-hidden="true"` (`template.ts:107`), removing the color-to-meaning key ("Points down the layers" / "Sideways, same layer" / "Points back up") from the accessibility tree entirely. Each edge's hit-test `<title>` does carry the verdict in words per-edge, so the specific-edge information isn't lost, but the general legend explaining the color scheme is unavailable to screen reader users. This predates this slice and isn't something this slice's scope (test-only, no redesign) permits fixing — flagging for a future backlog item rather than blocking this delivery.

## Keyboard Navigation Review

The reviewed template supports full keyboard operation of node selection: `nodeShape()` attaches both a `click` handler and a `keydown` handler that activates on `Enter` or `Space` (`template.ts:280-281`), and `button:focus-visible, input:focus-visible, .node:focus-visible` defines a visible focus ring. `Escape` clears the current selection globally.

**Non-blocking suggestion for QA:** the new Playwright spec (`tests/page.spec.ts`) exercises node and finding selection exclusively via `.click()` (e.g. lines 92, 157, 184, 207). None of the new tests drive the keyboard path (`Enter`/`Space` on a focused `.node`) that `template.ts` implements. This is a test-coverage gap, not an accessibility defect in the shipped page — the capability exists and works, it just isn't asserted by the new suite. Since the feature's Definition of Done ties to the Page acceptance criteria already covered, and adding a new assertion now would touch a file code-reviewer has already approved, I'm surfacing this as a suggestion for a follow-up rather than editing `page.spec.ts` myself.

## Fixes Applied

None. No markup, CSS, or component code in this slice's scope required a fix.

## Escalations

None requiring a redesign. See the two non-blocking observations above (legend `aria-hidden` scope reach, and keyboard-path test coverage) for optional follow-up outside this slice.