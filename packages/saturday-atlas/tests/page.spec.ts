import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { renderAtlasPage, scanDirectory } from '../src/index';

// Every assertion below targets a literal, known value the tangled-suite fixture (or its scan)
// actually produces — change that value and the matching test here must fail
// (shared/rules/test-repair-contract.md's "prove it can fail").

/** The declaration-scoped id a class declared inside the scanned suite gets: `class:<file>#<name>`. */
const id = (file: string, name: string) => `class:${file}#${name}`;

const FIXTURE = fileURLToPath(new URL('../fixtures/tangled-suite', import.meta.url));
const CART_PAGE = id('lib/site/cart.page.ts', 'CartPage');

const atlas = scanDirectory(FIXTURE);
const html = renderAtlasPage(atlas);
const tempDir = mkdtempSync(join(tmpdir(), 'atlas-page-test-'));
const htmlPath = join(tempDir, 'atlas.html');
writeFileSync(htmlPath, html);
const fileUrl = pathToFileURL(htmlPath).href;

test.afterAll(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

test.use({ colorScheme: 'light' });

interface RenderedEdge {
  classes: string;
  animationName: string;
  stroke: string;
  title: string;
}

/**
 * draw() appends each edge's `.edge` path immediately followed by its `.hit` path (which carries
 * the only element in the DOM naming both ends, via its <title>) — reading siblings in pairs
 * reconstructs which rendered edge is which, without touching the page's private `atlas` closure.
 */
async function renderedEdges(page: Page): Promise<RenderedEdge[]> {
  return page.evaluate(() => {
    const viewport = document.getElementById('viewport')!;
    const children = Array.from(viewport.children);
    const out: { classes: string; animationName: string; stroke: string; title: string }[] = [];
    for (let i = 0; i < children.length; i += 1) {
      const el = children[i] as SVGElement;
      if (!el.classList.contains('edge')) continue;
      const hit = children[i + 1] as SVGElement | undefined;
      const title = hit?.querySelector('title')?.textContent ?? '';
      const style = getComputedStyle(el);
      out.push({ classes: el.getAttribute('class') ?? '', animationName: style.animationName, stroke: style.stroke, title });
    }
    return out;
  });
}

function edgeByTitle(edges: RenderedEdge[], fragment: string): RenderedEdge {
  const match = edges.find((edge) => edge.title.includes(fragment));
  if (!match) throw new Error(`No rendered edge with a title containing "${fragment}"`);
  return match;
}

function tsFilesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return tsFilesUnder(path);
    return entry.name.endsWith('.ts') ? [path] : [];
  });
}

// A line of only braces/parens/semicolons (e.g. "}", "});") carries no fixture-specific
// information: it is certain to appear in the rendered page's own <script>/<style>, so
// including it would make this test fail on coincidence rather than on a real leak.
const isStructuralOnly = (line: string) => /^[{}();]*$/.test(line);

function fixtureSourceLines(dir: string): Set<string> {
  const lines = tsFilesUnder(dir).flatMap((file) => readFileSync(file, 'utf8').split('\n').map((line) => line.trim()));
  return new Set(lines.filter((line) => line.length > 0 && !isStructuralOnly(line)));
}

test.describe('Saturday atlas page, opened from disk', () => {
  test('makes zero network requests once the page has loaded', async ({ page }) => {
    // Per architecture-notes.md: the initial file:// document load is excluded by only
    // attaching the listener after goto() resolves, so this checks what the PAGE itself does
    // (click, filter) rather than how the browser instruments a file:// navigation.
    await page.goto(fileUrl);
    const requests: string[] = [];
    page.on('request', (request) => requests.push(request.url()));
    await page.locator('[aria-label="page CartPage"]').click();
    await page.locator('.finding').first().click();
    await page.getByLabel('Problems only').check();
    await page.getByLabel('Problems only').uncheck();
    expect(requests).toEqual([]);
  });

  test('renders one .node per Atlas node the scan produced, grouped under its layer column', async ({ page }) => {
    await page.goto(fileUrl);
    await expect(page.locator('.node')).toHaveCount(atlas.nodes.length);
    await expect(page.locator('[aria-label="page CartPage"]')).toHaveCount(1);
    await expect(page.locator('[aria-label="flow CheckoutFlow"]')).toHaveCount(1);
    await expect(page.locator('[aria-label="site Shop"]')).toHaveCount(1);
    await expect(page.locator('[aria-label="test cart.spec.ts"]')).toHaveCount(1);

    // Mirrors template.ts's COLUMNS grouping: a future rename or regrouping there must break this.
    const kinds = new Set(atlas.nodes.map((node) => node.kind));
    const expectedTitles = new Set<string>();
    if (kinds.has('test')) expectedTitles.add('Tests');
    if (kinds.has('site')) expectedTitles.add('Sites');
    if (kinds.has('flow')) expectedTitles.add('Flows');
    if (kinds.has('page')) expectedTitles.add('Pages');
    if (kinds.has('partial')) expectedTitles.add('Partials');
    if (kinds.has('element') || kinds.has('filter')) expectedTitles.add('Elements and filters');
    const renderedTitles = await page.locator('.col-title').allTextContents();
    expect(new Set(renderedTitles)).toEqual(expectedTitles);
  });

  test('colours a good edge green and animates it in its flow direction', async ({ page }) => {
    await page.goto(fileUrl);
    const edge = edgeByTitle(await renderedEdges(page), 'CheckoutFlow → LoginFlow');
    expect(edge.classes).toContain('edge good');
    expect(edge.animationName).toBe('flow');
    expect(edge.stroke).toBe('rgb(23, 138, 74)');
  });

  test('colours a sideways edge amber and does not flash it', async ({ page }) => {
    await page.goto(fileUrl);
    const edge = edgeByTitle(await renderedEdges(page), 'CartPage → CheckoutPage');
    expect(edge.classes).toContain('edge sideways');
    expect(edge.animationName).toBe('none');
    expect(edge.stroke).toBe('rgb(184, 110, 0)');
  });

  test('colours a wrong edge red and flashes it', async ({ page }) => {
    await page.goto(fileUrl);
    const edge = edgeByTitle(await renderedEdges(page), 'CartPage → CheckoutFlow');
    expect(edge.classes).toContain('edge wrong');
    expect(edge.animationName).toBe('flash');
    expect(edge.stroke).toBe('rgb(209, 32, 47)');
  });

  test('stops every edge animating under prefers-reduced-motion, keeping a wrong edge red', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(fileUrl);
    const edges = await renderedEdges(page);
    expect(edges.length).toBeGreaterThan(0);
    edges.forEach((edge) => expect(edge.animationName).toBe('none'));
    expect(edgeByTitle(edges, 'CartPage → CheckoutFlow').stroke).toBe('rgb(209, 32, 47)');
    await context.close();
  });

  test('clicking a node dims every unconnected node and edge, and lists its dependencies, dependents, elements and findings', async ({ page }) => {
    await page.goto(fileUrl);
    await page.locator('[aria-label="page CartPage"]').click();

    // HomePage shares no edge with CartPage; CheckoutFlow does (both directions) — confirmed by
    // scanner.test.ts's own 'colours dependencies by direction' and 'resolution' cases.
    expect(await page.locator('[aria-label="page HomePage"]').getAttribute('class')).toContain('dim');
    expect(await page.locator('[aria-label="flow CheckoutFlow"]').getAttribute('class')).not.toContain('dim');

    const cartNode = atlas.nodes.find((node) => node.id === CART_PAGE)!;
    const dependsOnCount = atlas.edges.filter((edge) => edge.from === CART_PAGE).length;
    const usedByCount = atlas.edges.filter((edge) => edge.to === CART_PAGE).length;
    const panel = page.locator('#panel');
    await expect(panel.locator('h2', { hasText: `Depends on (${dependsOnCount})` })).toHaveCount(1);
    await expect(panel.locator('h2', { hasText: `Used by (${usedByCount})` })).toHaveCount(1);
    await expect(panel.locator('table td code')).toHaveText(cartNode.elements.map((element) => element.selector));

    const cartFindings = atlas.findings.filter((finding) => finding.nodeIds.includes(CART_PAGE));
    expect(cartFindings.length).toBeGreaterThan(0);
    await expect(panel.locator('h2', { hasText: 'Findings' })).toHaveCount(1);
    // cart.page.ts:32's waitForTimeout(500) — the hard-wait finding scanner.test.ts's SMELL_TABLE documents.
    await expect(panel.getByText('A fixed wait.')).toHaveCount(1);
  });

  test('clicking a finding selects the node it is about and shows the file and line', async ({ page }) => {
    await page.goto(fileUrl);
    const finding = atlas.findings[0];
    const nodeName = atlas.nodes.find((node) => node.id === finding.nodeIds[0])!.name;

    await page.locator('.finding').first().click();

    await expect(page.locator(`[aria-label$=" ${nodeName}"].selected`)).toHaveCount(1);
    await expect(page.locator('#panel .where')).toHaveText(`${finding.file}${finding.line ? ':' + finding.line : ''}`);
  });

  test('switching on Problems only hides every good edge and every clean node', async ({ page }) => {
    await page.goto(fileUrl);
    await page.getByLabel('Problems only').check();
    await expect(page.locator('.edge.good')).toHaveCount(0);
    // HomePage touches only good edges and has no finding; CartPage has several of each.
    await expect(page.locator('[aria-label="page HomePage"]')).toHaveCount(0);
    await expect(page.locator('[aria-label="page CartPage"]')).toHaveCount(1);
  });

  test('renders a <script>-bearing selector as literal text and runs no script', async ({ page }) => {
    let dialogFired = false;
    page.on('dialog', (dialog) => {
      dialogFired = true;
      void dialog.dismiss();
    });

    await page.goto(fileUrl);
    await page.locator('[aria-label="page CheckoutPage"]').click();

    const scriptSelectorCell = page.locator('#panel table td code', { hasText: '<script>alert(1)</script>' });
    await expect(scriptSelectorCell).toHaveText('[data-testid="<script>alert(1)</script>"]');
    await expect(page.locator('#panel script')).toHaveCount(0);
    expect(dialogFired).toBe(false);
  });

  test("embeds no fixture source line beyond each finding's snippet", () => {
    // AC #11: the rendered HTML must hold no source line beyond what a finding's snippet
    // quotes. Trimmed the same way src/scan/text-smells.ts trims a snippet (matchingLines'
    // `text.trim()`), so a snippet line and its fixture-file counterpart compare equal.
    const snippetLines = new Set(atlas.findings.map((finding) => (finding.snippet ?? '').trim()));
    const nonSnippetFixtureLines = [...fixtureSourceLines(FIXTURE)].filter((line) => !snippetLines.has(line));

    expect(nonSnippetFixtureLines.length).toBeGreaterThan(0);
    nonSnippetFixtureLines.forEach((line) => expect(html).not.toContain(line));
  });
});

test.describe('Saturday atlas page, a subclass of an excluded base class', () => {
  // benchmarks/wdio-getters' Page class is extended by 5 page-layer classes, so it is excluded
  // from the graph (no node, no finding) per the base-class acceptance criterion — each
  // subclass's `extends` field names it instead. This exercises template.ts's renderNode()
  // 'Extends: ' line in a real browser: render.test.ts runs under vitest's node environment and
  // only asserts the embedded JSON payload, never the client script, so this line (like the
  // pre-existing, structurally identical `placedBy` line beside it) had no test that could fail
  // if the rendering broke. See implementation-notes.md's Deviations section.
  const WDIO_FIXTURE = fileURLToPath(new URL('../benchmarks/wdio-getters', import.meta.url));
  const wdioAtlas = scanDirectory(WDIO_FIXTURE);
  const wdioHtml = renderAtlasPage(wdioAtlas);
  const wdioTempDir = mkdtempSync(join(tmpdir(), 'atlas-page-wdio-test-'));
  const wdioHtmlPath = join(wdioTempDir, 'atlas.html');
  writeFileSync(wdioHtmlPath, wdioHtml);
  const wdioFileUrl = pathToFileURL(wdioHtmlPath).href;

  test.afterAll(() => {
    rmSync(wdioTempDir, { recursive: true, force: true });
  });

  test('names the excluded base class on each of its subclasses, and gets no node of its own', async ({ page }) => {
    const loginPage = wdioAtlas.nodes.find((node) => node.name === 'LoginPage');
    expect(loginPage?.extends).toBe('Page');
    expect(wdioAtlas.nodes.some((node) => node.name === 'Page')).toBe(false);

    await page.goto(wdioFileUrl);
    await page.locator('[aria-label="page LoginPage"]').click();
    await expect(page.locator('#panel .muted', { hasText: 'Extends: Page' })).toHaveCount(1);
    await expect(page.locator('[aria-label="page Page"]')).toHaveCount(0);
  });
});
