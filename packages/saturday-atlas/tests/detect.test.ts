import { describe, expect, it } from 'vitest';
import { detectPreset } from '../src/config/detect';
import { parseSource } from '../src/scan/source-files';

describe('detectPreset', () => {
  it('chooses saturday when a class extends a Saturday base class, even alongside *Page classes', () => {
    const saturdayFile = parseSource('lib/s.site.ts', "import { BaseSite } from '@orieken/saturday-core';\nexport class Shop extends BaseSite {}");
    const pageFile = parseSource('lib/x.page.ts', 'export class XPage {}');
    expect(detectPreset([saturdayFile, pageFile])).toEqual({ preset: 'saturday', reason: '1 class(es) extend a Saturday base class' });
  });

  it('chooses saturday for a class that transitively extends a Saturday base class', () => {
    const base = parseSource('lib/base.ts', "import { BasePage } from '@orieken/saturday-core';\nclass IntermediatePage extends BasePage {}");
    const sub = parseSource('lib/x.ts', 'class XPage extends IntermediatePage {}');
    expect(detectPreset([base, sub]).preset).toBe('saturday');
  });

  it('chooses playwright-fixtures when a file calls test.extend and no Saturday class exists', () => {
    const fixtureFile = parseSource('fixtures.ts', "import { test as base } from '@playwright/test';\nexport const test = base.extend({ shop: async ({ page }, use) => { await use(page); } });");
    expect(detectPreset([fixtureFile])).toEqual({ preset: 'playwright-fixtures', reason: '1 file(s) call test.extend' });
  });

  it('chooses page-object when a class name ends in Page and nothing else matches first', () => {
    const pageFile = parseSource('lib/cart.page.ts', 'export class CartPage {}');
    expect(detectPreset([pageFile])).toEqual({ preset: 'page-object', reason: '1 classes named *Page' });
  });

  it('defaults to saturday when nothing matches', () => {
    const plain = parseSource('lib/util.ts', 'export class Logger {}');
    expect(detectPreset([plain])).toEqual({ preset: 'saturday', reason: 'default' });
  });
});
