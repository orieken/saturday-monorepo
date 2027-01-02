import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { LayerMap, LayerRule } from '../src/config/layer-map';
import { ClassIndex, declaredClassId, testNodeId } from '../src/scan/class-index';
import { buildProgram } from '../src/scan/program';
import { parseSource, SourceFile } from '../src/scan/source-files';

const PAGE_RULE: LayerRule = { matcher: { kind: 'name', glob: '*Page' }, layer: 'page', source: "preset:test name '*Page'" };
const PARTIAL_RULE: LayerRule = { matcher: { kind: 'name', glob: '*Partial' }, layer: 'partial', source: "preset:test name '*Partial'" };

function buildIndex(files: SourceFile[], rules: LayerRule[] = [PAGE_RULE, PARTIAL_RULE], externalClasses: Record<string, any> = {}): ClassIndex {
  const { checker } = buildProgram(files);
  const layerMap = new LayerMap({ userRules: [], presetRules: rules, externalClasses, isFixtureSite: false });
  return new ClassIndex(files, checker, layerMap);
}

/** The first identifier matching `text`, at the given zero-based occurrence (0 = its declaration/import). */
function findIdentifier(file: SourceFile, text: string, occurrence = 0): ts.Identifier {
  const matches: ts.Identifier[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node) && node.text === text) matches.push(node);
    node.forEachChild(visit);
  };
  visit(file.ast);
  return matches[occurrence];
}

describe('ClassIndex base-class exclusion', () => {
  it('gives a class no node when 2+ same-layer subclasses directly extend it, and names it on each subclass', () => {
    const base = parseSource('lib/page.ts', 'export default class Page {}');
    const a = parseSource('lib/a.page.ts', "import Page from './page';\nexport class APage extends Page {}");
    const b = parseSource('lib/b.page.ts', "import Page from './page';\nexport class BPage extends Page {}");
    const index = buildIndex([base, a, b]);

    expect(index.nodes.has(declaredClassId('lib/page.ts', 'Page'))).toBe(false);
    expect(index.nodes.get(declaredClassId('lib/a.page.ts', 'APage'))?.extends).toBe('Page');
    expect(index.nodes.get(declaredClassId('lib/b.page.ts', 'BPage'))?.extends).toBe('Page');
  });

  it('keeps its own node when only one subclass extends it', () => {
    const base = parseSource('lib/page.ts', 'export default class Page {}');
    const a = parseSource('lib/a.page.ts', "import Page from './page';\nexport class APage extends Page {}");
    const index = buildIndex([base, a]);

    expect(index.nodes.has(declaredClassId('lib/page.ts', 'Page'))).toBe(true);
    expect(index.nodes.get(declaredClassId('lib/a.page.ts', 'APage'))?.extends).toBeUndefined();
  });

  it('does not exclude a base class whose subclasses land in different layers', () => {
    const base = parseSource('lib/shared.ts', 'export default class Shared {}');
    const a = parseSource('lib/a.page.ts', "import Shared from './shared';\nexport class APage extends Shared {}");
    const b = parseSource('lib/b.partial.ts', "import Shared from './shared';\nexport class BPartial extends Shared {}");
    const index = buildIndex([base, a, b]);

    expect(index.nodes.has(declaredClassId('lib/shared.ts', 'Shared'))).toBe(true);
    expect(index.nodes.get(declaredClassId('lib/a.page.ts', 'APage'))?.extends).toBeUndefined();
    expect(index.nodes.get(declaredClassId('lib/b.partial.ts', 'BPartial'))?.extends).toBeUndefined();
  });

  it('does not exclude a mapped base class whose only two subclasses are both unmapped', () => {
    // Base is itself mapped (matches PAGE_RULE), but its two subclasses match no layer rule at
    // all, so both resolve to 'unmapped' and must not be counted as "2+ same-layer subclasses".
    const base = parseSource('lib/widget.page.ts', 'export default class WidgetPage {}');
    const a = parseSource('lib/one.ts', "import WidgetPage from './widget.page';\nexport class One extends WidgetPage {}");
    const b = parseSource('lib/two.ts', "import WidgetPage from './widget.page';\nexport class Two extends WidgetPage {}");
    const index = buildIndex([base, a, b]);

    expect(index.nodes.has(declaredClassId('lib/widget.page.ts', 'WidgetPage'))).toBe(true);
    expect(index.nodes.get(declaredClassId('lib/one.ts', 'One'))?.extends).toBeUndefined();
    expect(index.nodes.get(declaredClassId('lib/two.ts', 'Two'))?.extends).toBeUndefined();
  });
});

describe('ClassIndex test-file-declared classes', () => {
  it('gives a class declared inside a test file no node of its own, and resolves a reference to it to the test node', () => {
    const world = parseSource('features/support/world.ts', 'export class WorldImpl {}\nconst w = new WorldImpl();\nw;');
    const hooks = parseSource('features/support/hooks.ts', "import { WorldImpl } from './world';\nconst x: WorldImpl = undefined as any;\nx;");
    const index = buildIndex([world, hooks]);

    expect(index.nodes.has(declaredClassId('features/support/world.ts', 'WorldImpl'))).toBe(false);
    const reference = findIdentifier(hooks, 'WorldImpl', 1);
    expect(index.resolve(reference)).toBe(testNodeId('features/support/world.ts'));
  });
});

describe('ClassIndex instance-export resolution', () => {
  it('resolves `export default new X()`, referenced from another file, to X\'s class node', () => {
    const page = parseSource('lib/page.ts', 'export default class Page {}');
    const item = parseSource(
      'lib/item.page.ts',
      "import Page from './page';\nclass ItemPage extends Page {\n  sayHi() {}\n}\nexport default new ItemPage();",
    );
    const consumer = parseSource('lib/consumer.ts', "import ItemPage from './item.page';\nItemPage.sayHi();");
    const index = buildIndex([page, item, consumer]);

    const reference = findIdentifier(consumer, 'ItemPage', 1);
    expect(index.resolve(reference)).toBe(declaredClassId('lib/item.page.ts', 'ItemPage'));
  });

  it('resolves `export const x = new X()`, referenced from another file, to X\'s class node', () => {
    const page = parseSource('lib/page.ts', 'export default class Page {}');
    const item = parseSource(
      'lib/item.page.ts',
      "import Page from './page';\nclass ItemPage extends Page {\n  sayHi() {}\n}\nexport const itemPage = new ItemPage();",
    );
    const consumer = parseSource('lib/consumer.ts', "import { itemPage } from './item.page';\nitemPage.sayHi();");
    const index = buildIndex([page, item, consumer]);

    const reference = findIdentifier(consumer, 'itemPage', 1);
    expect(index.resolve(reference)).toBe(declaredClassId('lib/item.page.ts', 'ItemPage'));
  });

  it('falls back to resolveExternal when the instance export names a class with no local declaration', () => {
    const external = parseSource('lib/widget.ts', "import Widget from 'external-lib';\nexport default new Widget();");
    const consumer = parseSource('lib/consumer.ts', "import Widget from './widget';\nWidget.render();");
    const index = buildIndex([external, consumer], [], { Widget: 'element' });

    const reference = findIdentifier(consumer, 'Widget', 1);
    expect(index.resolve(reference)).toBe('class:Widget');
  });
});
