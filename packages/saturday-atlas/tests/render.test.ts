import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/domain/model';
import { renderAtlasPage } from '../src/report/render';
import { DATA_PLACEHOLDER } from '../src/report/template';

const atlas: Atlas = {
  meta: { root: 'suite', generatedAt: '2026-12-30T00:00:00.000Z', fileCount: 1, tool: 'test' },
  nodes: [{ id: 'class:P', name: 'P', kind: 'page', file: 'p.ts', line: 1, isExternal: false, lineCount: 1, publicMemberCount: 0,
    elements: [{ name: 'x', className: 'ButtonElement', selector: '</script><script>alert(1)</script>', line: 1 }] }],
  edges: [],
  findings: [],
};

describe('renderAtlasPage', () => {
  const page = renderAtlasPage(atlas);

  it('embeds the atlas in place of the placeholder', () => {
    expect(page).not.toContain(DATA_PLACEHOLDER);
    expect(page).toContain('"name":"P"');
  });

  it('cannot be closed early by a selector from the scanned suite', () => {
    expect(page.match(/<\/script>/g)).toHaveLength(2);
    const json = page.slice(page.indexOf('application/json">') + 18, page.indexOf('</script>'));
    expect(JSON.parse(json).nodes[0].elements[0].selector).toBe('</script><script>alert(1)</script>');
  });
});
