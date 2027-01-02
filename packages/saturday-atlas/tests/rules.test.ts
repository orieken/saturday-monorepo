import { describe, expect, it } from 'vitest';
import { AtlasNode, NodeKind } from '../src/domain/model';
import { buildEdges, godPageFindings, judgeDirection, stronglyConnected, unmappedClassFindings, unusedPageFindings } from '../src/domain/rules';

function node(id: string, kind: NodeKind, extra: Partial<AtlasNode> = {}): AtlasNode {
  return { id, name: id, kind, file: `${id}.ts`, line: 1, isExternal: false, elements: [], lineCount: 10, publicMemberCount: 1, ...extra };
}

describe('judgeDirection', () => {
  it.each([
    ['test', 'site', 'good'],
    ['site', 'page', 'good'],
    ['flow', 'page', 'good'],
    ['page', 'element', 'good'],
    ['partial', 'element', 'good'],
    ['flow', 'flow', 'good'],
    ['page', 'page', 'sideways'],
    ['element', 'filter', 'sideways'],
    ['page', 'flow', 'wrong'],
    ['page', 'site', 'wrong'],
    ['element', 'page', 'wrong'],
    ['partial', 'page', 'wrong'],
    ['page', 'test', 'wrong'],
    ['test', 'test', 'wrong'],
  ] as const)('%s -> %s is %s', (from, to, verdict) => {
    expect(judgeDirection(from, to)).toBe(verdict);
  });
});

describe('buildEdges', () => {
  const nodes = new Map([node('A', 'page'), node('B', 'flow')].map((n) => [n.id, n]));

  it('merges repeated references and counts them', () => {
    const edges = buildEdges([
      { from: 'A', to: 'B', file: 'A.ts', line: 3, via: 'new' },
      { from: 'A', to: 'B', file: 'A.ts', line: 9, via: 'type' },
      { from: 'A', to: 'B', file: 'A.ts', line: 12, via: 'new' },
    ], nodes);
    expect(edges).toEqual([{ id: 'A->B', from: 'A', to: 'B', verdict: 'wrong', count: 3, file: 'A.ts', line: 3, via: ['new', 'type'] }]);
  });

  it('drops self references and unknown ends', () => {
    const edges = buildEdges([
      { from: 'A', to: 'A', file: 'A.ts', line: 1, via: 'reference' },
      { from: 'A', to: 'missing', file: 'A.ts', line: 1, via: 'reference' },
    ], nodes);
    expect(edges).toEqual([]);
  });

  it('gives an edge touching an unmapped node no verdict at all', () => {
    const mixed = new Map([node('A', 'page'), node('U', 'unmapped')].map((n) => [n.id, n]));
    const edges = buildEdges([
      { from: 'A', to: 'U', file: 'A.ts', line: 1, via: 'reference' },
      { from: 'U', to: 'A', file: 'U.ts', line: 1, via: 'reference' },
    ], mixed);
    expect(edges).toEqual([]);
  });

  it('draws no edge and produces no finding between two distinct test nodes', () => {
    const testNodes = new Map([node('T1', 'test'), node('T2', 'test')].map((n) => [n.id, n]));
    const edges = buildEdges([{ from: 'T1', to: 'T2', file: 'T1.ts', line: 1, via: 'type' }], testNodes);
    expect(edges).toEqual([]);
  });

  it('still judges an edge where only one end is a test node', () => {
    const mixed = new Map([node('A', 'page'), node('T', 'test')].map((n) => [n.id, n]));
    const edges = buildEdges([{ from: 'A', to: 'T', file: 'A.ts', line: 1, via: 'reference' }], mixed);
    expect(edges).toEqual([{ id: 'A->T', from: 'A', to: 'T', verdict: 'wrong', count: 1, file: 'A.ts', line: 1, via: ['reference'] }]);
  });
});

describe('unmappedClassFindings', () => {
  it('reports no finding when nothing is unmapped', () => {
    const nodes = new Map([node('A', 'page')].map((n) => [n.id, n]));
    expect(unmappedClassFindings(nodes)).toEqual([]);
  });

  it('reports the count and names, capped at the first 8', () => {
    const unmappedNodes = Array.from({ length: 9 }, (_, i) => node(`U${i}`, 'unmapped', { name: `Unmapped${i}` }));
    const nodes = new Map(unmappedNodes.map((n) => [n.id, n]));
    const findings = unmappedClassFindings(nodes);
    expect(findings).toHaveLength(1);
    expect(findings[0].severity).toBe('info');
    expect(findings[0].nodeIds).toHaveLength(9);
    expect(findings[0].message).toContain('9 class(es) have no layer');
    expect(findings[0].message).not.toContain('Unmapped8');
  });
});

describe('stronglyConnected', () => {
  it('finds a loop and leaves a chain as single nodes', () => {
    const groups = stronglyConnected([
      { from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }, { from: 'c', to: 'd' },
    ]);
    expect(groups.find((group) => group.length > 1)?.sort()).toEqual(['a', 'b', 'c']);
    expect(groups.filter((group) => group.length === 1)).toEqual([['d']]);
  });
});

describe('page rules', () => {
  it('reports a page that only its site reaches', () => {
    const nodes = new Map([node('S', 'site'), node('P', 'page'), node('Q', 'page'), node('F', 'flow')].map((n) => [n.id, n]));
    const edges = buildEdges([
      { from: 'S', to: 'P', file: 's', line: 1, via: 'reference' },
      { from: 'S', to: 'Q', file: 's', line: 1, via: 'reference' },
      { from: 'F', to: 'Q', file: 'f', line: 1, via: 'lookup' },
    ], nodes);
    expect(unusedPageFindings(edges, nodes).map((finding) => finding.nodeIds)).toEqual([['P']]);
  });

  it('reports a page over the member or line limit', () => {
    const nodes = new Map([
      node('Big', 'page', { publicMemberCount: 21 }),
      node('Long', 'page', { lineCount: 201 }),
      node('Fine', 'page', { publicMemberCount: 20, lineCount: 200 }),
    ].map((n) => [n.id, n]));
    expect(godPageFindings(nodes).map((finding) => finding.nodeIds[0])).toEqual(['Big', 'Long']);
  });
});
