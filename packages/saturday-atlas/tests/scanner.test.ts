import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildAtlas, scanDirectory } from '../src/scan/scanner';
import { parseSource } from '../src/scan/source-files';

const FIXTURE = resolve(__dirname, '../fixtures/tangled-suite');

describe('scanDirectory on the tangled fixture', () => {
  const atlas = scanDirectory(FIXTURE);
  const verdict = (from: string, to: string) => atlas.edges.find((edge) => edge.from === from && edge.to === to)?.verdict;
  const rules = atlas.findings.map((finding) => finding.rule);

  it('places each class in its layer', () => {
    const kinds = Object.fromEntries(atlas.nodes.map((n) => [n.name, n.kind]));
    expect(kinds).toMatchObject({ Shop: 'site', CheckoutFlow: 'flow', CartPage: 'page', PriceTag: 'element', ButtonElement: 'element', 'cart.spec.ts': 'test' });
  });

  it('colours dependencies by direction', () => {
    expect(verdict('class:Shop', 'class:CartPage')).toBe('good');
    expect(verdict('class:CheckoutFlow', 'class:LoginFlow')).toBe('good');
    expect(verdict('class:CartPage', 'class:CheckoutFlow')).toBe('wrong');
    expect(verdict('class:CartPage', 'class:Shop')).toBe('wrong');
    expect(verdict('class:PriceTag', 'class:CartPage')).toBe('wrong');
    expect(verdict('class:CheckoutPage', 'test:features/step_definitions/checkout.steps.ts')).toBe('wrong');
    expect(verdict('class:CartPage', 'class:CheckoutPage')).toBe('sideways');
  });

  it('follows site accessors from tests', () => {
    expect(verdict('test:tests/cart.spec.ts', 'class:HomePage')).toBe('good');
  });

  it('does not count the BaseSite constructor parameter as a dependency', () => {
    expect(atlas.edges.some((edge) => edge.to === 'class:BaseSite')).toBe(false);
  });

  it('reports one of each smell the fixture holds', () => {
    expect(new Set(rules)).toEqual(new Set([
      'wrong-direction', 'sideways', 'cycle', 'test-bypasses-model', 'raw-locator-in-page', 'assertion-in-model', 'hard-wait', 'unused-page',
    ]));
    expect(atlas.findings.find((finding) => finding.rule === 'unused-page')?.nodeIds).toEqual(['class:LegacyPromoPage']);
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
});

describe('buildAtlas on small sources', () => {
  const page = (body: string) => parseSource('lib/x.page.ts', `import { BasePage } from '@orieken/saturday-core';\nexport class XPage extends BasePage {\n${body}\n}\n`);

  it('leaves a clean page with no findings once a test reaches it', () => {
    const site = parseSource('lib/s.site.ts', `export class S extends BaseSite { init() { this.registerPage('x', XPage); } get x(): XPage { return this.getPage('x'); } }`);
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
});
