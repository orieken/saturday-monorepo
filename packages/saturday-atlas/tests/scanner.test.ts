import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { buildAtlas, scanDirectory } from '../src/scan/scanner';
import { parseSource } from '../src/scan/source-files';
import { renderAtlasPage } from '../src/report/render';

const FIXTURE = resolve(__dirname, '../fixtures/tangled-suite');

/** The declaration-scoped id a class declared inside the scanned suite gets: `class:<file>#<name>`. */
const id = (file: string, name: string) => `class:${file}#${name}`;

describe('scanDirectory on the tangled fixture', () => {
  const atlas = scanDirectory(FIXTURE);
  const verdict = (from: string, to: string) => atlas.edges.find((edge) => edge.from === from && edge.to === to)?.verdict;
  const rules = atlas.findings.map((finding) => finding.rule);

  const shop = id('lib/site/shop.site.ts', 'Shop');
  const cartPage = id('lib/site/cart.page.ts', 'CartPage');
  const checkoutPage = id('lib/site/checkout.page.ts', 'CheckoutPage');
  const homePage = id('lib/site/home.page.ts', 'HomePage');
  const legacyPromoPage = id('lib/site/legacy-promo.page.ts', 'LegacyPromoPage');
  const kingdomWikiPage = id('lib/site/kingdom-wiki.page.ts', 'KingdomWikiPage');
  const checkoutFlow = id('lib/site/flows/checkout.flow.ts', 'CheckoutFlow');
  const loginFlow = id('lib/site/flows/login.flow.ts', 'LoginFlow');
  const priceTag = id('lib/site/elements/price-tag.element.ts', 'PriceTag');
  const badgeA = id('lib/site/elements/badge-a.element.ts', 'BadgeElement');
  const badgeB = id('lib/site/elements/badge-b.element.ts', 'BadgeElement');

  it('places each class in its layer', () => {
    const kinds = Object.fromEntries(atlas.nodes.map((n) => [n.name, n.kind]));
    expect(kinds).toMatchObject({ Shop: 'site', CheckoutFlow: 'flow', CartPage: 'page', PriceTag: 'element', ButtonElement: 'element', 'cart.spec.ts': 'test' });
  });

  it('colours dependencies by direction', () => {
    expect(verdict(shop, cartPage)).toBe('good');
    expect(verdict(checkoutFlow, loginFlow)).toBe('good');
    expect(verdict(cartPage, checkoutFlow)).toBe('wrong');
    expect(verdict(cartPage, shop)).toBe('wrong');
    expect(verdict(priceTag, cartPage)).toBe('wrong');
    expect(verdict(checkoutPage, 'test:features/step_definitions/checkout.steps.ts')).toBe('wrong');
    expect(verdict(cartPage, checkoutPage)).toBe('sideways');
  });

  it('follows site accessors from tests', () => {
    expect(verdict('test:tests/cart.spec.ts', homePage)).toBe('good');
  });

  it('does not count the BaseSite constructor parameter as a dependency', () => {
    expect(atlas.edges.some((edge) => edge.to === 'class:BaseSite')).toBe(false);
  });

  it('reports one of each smell the fixture holds', () => {
    expect(new Set(rules)).toEqual(new Set([
      'wrong-direction', 'sideways', 'cycle', 'test-bypasses-model', 'raw-locator-in-page', 'assertion-in-model', 'hard-wait', 'unused-page', 'god-page',
    ]));
    expect(atlas.findings.find((finding) => finding.rule === 'unused-page')?.nodeIds).toEqual([legacyPromoPage]);
    expect(atlas.findings.find((finding) => finding.rule === 'god-page')?.nodeIds).toEqual([kingdomWikiPage]);
  });

  it('records registered elements with their selectors', () => {
    const home = atlas.nodes.find((n) => n.name === 'HomePage')!;
    expect(home.elements.map((element) => [element.name, element.className, element.selector])).toEqual([
      ['addToCart', 'ButtonElement', '[data-testid="add-to-cart-btn"]'],
      ['cartLink', 'ButtonElement', '[data-testid="cart-link"]'],
    ]);
  });

  it('lists errors before warnings before info', () => {
    const order = atlas.findings.map((finding) => finding.severity);
    expect(order.indexOf('warning')).toBeGreaterThan(order.lastIndexOf('error'));
    expect(order.indexOf('info')).toBeGreaterThan(order.lastIndexOf('warning'));
  });

  /**
   * Every smell in the smell table, keyed by rule id, with the severity/file/line of a
   * representative finding the tangled fixture produces for it. A smell missing from this
   * table — or the fixture no longer producing it — fails the 'covers every smell' test below.
   */
  const SMELL_TABLE: Record<string, { severity: string; file: string; line: number }> = {
    'wrong-direction': { severity: 'error', file: 'lib/site/cart.page.ts', line: 22 },
    sideways: { severity: 'warning', file: 'lib/site/cart.page.ts', line: 21 },
    cycle: { severity: 'error', file: 'lib/site/cart.page.ts', line: 8 },
    'test-bypasses-model': { severity: 'error', file: 'features/step_definitions/checkout.steps.ts', line: 12 },
    'raw-locator-in-page': { severity: 'warning', file: 'lib/site/cart.page.ts', line: 27 },
    'assertion-in-model': { severity: 'warning', file: 'lib/site/cart.page.ts', line: 2 },
    'hard-wait': { severity: 'warning', file: 'lib/site/cart.page.ts', line: 32 },
    'unused-page': { severity: 'info', file: 'lib/site/legacy-promo.page.ts', line: 6 },
    'god-page': { severity: 'warning', file: 'lib/site/kingdom-wiki.page.ts', line: 7 },
  };

  it.each(Object.entries(SMELL_TABLE))('reports a %s Finding with the correct severity, file and line', (rule, expected) => {
    const finding = atlas.findings.find((candidate) => candidate.rule === rule);
    expect(finding, `expected a '${rule}' finding`).toBeDefined();
    expect(finding!.id.startsWith(rule)).toBe(true);
    expect({ severity: finding!.severity, file: finding!.file, line: finding!.line }).toEqual(expected);
  });

  it('covers every smell in the smell table and none the fixture no longer exercises', () => {
    expect(new Set(rules)).toEqual(new Set(Object.keys(SMELL_TABLE)));
  });

  describe('the rendered HTML, after the resolver change', () => {
    const html = renderAtlasPage(atlas);

    it('embeds each finding\'s own snippet', () => {
      expect(html).toContain('this.page.locator');
      expect(html).toContain('waitForTimeout(500)');
    });

    it('carries no fixture source line beyond the lines the findings\' snippets quote', () => {
      const nonSnippetLines = [
        '/** Tangled on purpose: it runs a flow, knows its site, opens another page and asserts. */',
        '/** Deliberately oversized: more public members than the god-page limit allows. */',
        "async checkoutNow(): Promise<CheckoutPage> {",
        "this.registerElement('checkoutBtn', ButtonElement, '[data-testid=\"checkout-btn\"]');",
      ];
      nonSnippetLines.forEach((line) => expect(html).not.toContain(line));
    });
  });

  describe('resolution', () => {
    it('resolves getPage("name") through the site registry to the class registered under that name', () => {
      expect(verdict(checkoutFlow, cartPage)).toBe('good');
    });

    it('keeps two same-named classes in different files as distinct nodes, each resolving only to its own file\'s class', () => {
      const badgeNodes = atlas.nodes.filter((n) => n.name === 'BadgeElement');
      expect(badgeNodes.map((n) => n.id).sort()).toEqual([badgeA, badgeB].sort());
      expect(verdict(legacyPromoPage, badgeA)).toBe('good');
      expect(verdict(kingdomWikiPage, badgeB)).toBe('good');
      expect(verdict(legacyPromoPage, badgeB)).toBeUndefined();
      expect(verdict(kingdomWikiPage, badgeA)).toBeUndefined();
    });

    it('resolves an aliased import (`BadgeElement as PromoBadge`) to the class it aliases', () => {
      expect(atlas.edges.some((edge) => edge.from === legacyPromoPage && edge.to === badgeA)).toBe(true);
    });

    it('resolves a class imported through an index.ts barrel to the file that declares it', () => {
      const priceTagNode = atlas.nodes.find((n) => n.id === priceTag)!;
      expect(priceTagNode.file).toBe('lib/site/elements/price-tag.element.ts');
      expect(verdict(kingdomWikiPage, priceTag)).toBe('good');
    });
  });
});

describe('buildAtlas on small sources', () => {
  const page = (body: string) => parseSource('lib/x.page.ts', `import { BasePage } from '@orieken/saturday-core';\nexport class XPage extends BasePage {\n${body}\n}\n`);

  it('leaves a clean page with no findings once a test reaches it', () => {
    const site = parseSource(
      'lib/s.site.ts',
      [
        "import { BaseSite } from '@orieken/saturday-core';",
        "import { XPage } from './x.page';",
        "export class S extends BaseSite { init() { this.registerPage('x', XPage); } get x(): XPage { return this.getPage('x'); } }",
      ].join('\n'),
    );
    const test = parseSource('tests/x.spec.ts', `test('t', async () => { await site.x.open(); });`);
    const atlas = buildAtlas([page('  async open() {}'), site, test], '/suite');
    expect(atlas.findings).toEqual([]);
  });

  it('ignores a commented-out bypass and a test file that never touches the model', () => {
    const test = parseSource('tests/raw.spec.ts', `// page.locator('x')\ntest('t', () => {});`);
    const atlas = buildAtlas([test], '/suite');
    expect(atlas.nodes).toEqual([]);
  });

  it('flags a node:assert import in a page', () => {
    const file = parseSource('lib/y.page.ts', `import assert from 'node:assert';\nexport class YPage extends BasePage {}`);
    expect(buildAtlas([file], '/suite').findings.map((finding) => finding.rule)).toContain('assertion-in-model');
  });

  it('stops at an extends loop instead of recursing forever', () => {
    const file = parseSource('lib/loop.ts', `class A extends B {}\nclass B extends A {}`);
    expect(buildAtlas([file], '/suite').nodes).toEqual([]);
  });

  it('reports a syntax error to stderr by file path and keeps scanning the rest of the suite', () => {
    const broken = parseSource('lib/broken.page.ts', `import { BasePage } from '@orieken/saturday-core';\nexport class BrokenPage extends BasePage {\n  async open() {\n`);
    const fine = parseSource('lib/fine.page.ts', `import { BasePage } from '@orieken/saturday-core';\nexport class FinePage extends BasePage {}`);
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const atlas = buildAtlas([broken, fine], '/suite');
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('lib/broken.page.ts'));
    expect(atlas.nodes.some((n) => n.name === 'FinePage')).toBe(true);
    spy.mockRestore();
  });
});

describe('scanDirectory performance budget', () => {
  it('scans apps/ye-olde-magic-shop in under 5 seconds', () => {
    const appRoot = resolve(__dirname, '../../../apps/ye-olde-magic-shop');
    const start = performance.now();
    const atlas = scanDirectory(appRoot);
    const elapsedMs = performance.now() - start;
    expect(atlas.nodes.length).toBeGreaterThan(0);
    expect(elapsedMs).toBeLessThan(5000);
  });
});
