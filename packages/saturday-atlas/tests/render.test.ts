import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Atlas, AtlasEdge, AtlasNode, Finding } from '../src/domain/model';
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
    expect(JSON.parse(json).atlas.nodes[0].elements[0].selector).toBe('</script><script>alert(1)</script>');
  });

  it('embeds a null review when none was run', () => {
    expect(page).toContain('"review":null');
  });
});

describe('the review panel renders with textContent only', () => {
  it('template.ts never assigns innerHTML', () => {
    const text = readFileSync(resolve(__dirname, '../src/report/template.ts'), 'utf8');
    expect(text).not.toContain('innerHTML');
  });
});

const SYNTHETIC_VERDICTS = ['good', 'sideways', 'wrong'] as const;

function buildSyntheticNode(i: number): AtlasNode {
  return {
    id: `class:synthetic/node-${i}.page.ts#Node${i}`,
    name: `Node${i}`,
    kind: 'page',
    file: `synthetic/node-${i}.page.ts`,
    line: 1,
    isExternal: false,
    elements: [
      { name: 'primary', className: 'ButtonElement', selector: `[data-testid="node-${i}-primary-btn"]`, line: 5 },
      { name: 'secondary', className: 'InputElement', selector: `[data-testid="node-${i}-secondary-input"]`, line: 6 },
    ],
    lineCount: 24,
    publicMemberCount: 3,
  };
}

function buildSyntheticEdge(fromNode: AtlasNode, toNode: AtlasNode, verdict: (typeof SYNTHETIC_VERDICTS)[number]): AtlasEdge {
  return {
    id: `${fromNode.id}->${toNode.id}`,
    from: fromNode.id,
    to: toNode.id,
    verdict,
    count: 1,
    file: fromNode.file,
    line: 10,
    via: ['reference'],
  };
}

function buildSyntheticFinding(node: AtlasNode): Finding {
  return {
    id: `hard-wait:${node.file}:12`,
    rule: 'hard-wait',
    severity: 'warning',
    message: 'A fixed wait. Wait for the condition you need instead.',
    nodeIds: [node.id],
    file: node.file,
    line: 12,
    snippet: 'await this.page.waitForTimeout(500);',
  };
}

/** A 200-node atlas, built directly rather than scanned, to measure renderAtlasPage()'s output size. */
function syntheticAtlas(nodeCount: number): Atlas {
  const nodes: AtlasNode[] = Array.from({ length: nodeCount }, (_, i) => buildSyntheticNode(i));
  const edges: AtlasEdge[] = nodes.slice(1).map((node, i) => buildSyntheticEdge(nodes[i], node, SYNTHETIC_VERDICTS[i % SYNTHETIC_VERDICTS.length]));
  const findings: Finding[] = nodes.filter((_, i) => i % 10 === 0).map((node) => buildSyntheticFinding(node));
  return { meta: { root: 'synthetic', generatedAt: '2026-12-30T00:00:00.000Z', fileCount: nodeCount, tool: 'test' }, nodes, edges, findings };
}

describe('renderAtlasPage at the 200-node size budget', () => {
  it('keeps the rendered HTML under 1 MiB for a 200-node atlas', () => {
    const bytes = Buffer.byteLength(renderAtlasPage(syntheticAtlas(200)), 'utf8');
    // Measured so QA can carry the actual figure into qa-report.md rather than re-deriving it.
    console.info(`200-node atlas: ${bytes} bytes (budget 1,048,576)`);
    expect(bytes).toBeLessThan(1_048_576);
  });
});
