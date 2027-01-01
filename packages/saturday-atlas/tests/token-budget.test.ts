import { describe, expect, it } from 'vitest';
import { Atlas, AtlasEdge } from '../src/domain/model';
import { ReviewInput } from '../src/domain/review';
import { applyTokenBudget, estimateTokens } from '../src/review/token-budget';

function edge(id: string, verdict: AtlasEdge['verdict']): AtlasEdge {
  return { id, from: `${id}-from`, to: `${id}-to`, verdict, count: 1, file: 'f.ts', line: 1, via: ['ref'] };
}

function inputWithEdges(edges: AtlasEdge[]): ReviewInput {
  const atlas: Atlas = { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [], edges, findings: [] };
  return { atlas, rulesPack: [], sourceFiles: [] };
}

describe('estimateTokens', () => {
  it('estimates a local, offline token count as text length divided by 4, rounded up', () => {
    expect(estimateTokens('abcd')).toBe(1);
    expect(estimateTokens('abcde')).toBe(2);
    expect(estimateTokens('')).toBe(0);
  });
});

describe('applyTokenBudget', () => {
  it('returns the input unchanged when under the ceiling', () => {
    const input = inputWithEdges([edge('e1', 'good')]);
    const result = applyTokenBudget(input, 150_000);
    expect(result.kind).toBe('ok');
    if (result.kind === 'ok') {
      expect(result.input).toEqual(input);
      expect(result.tokenCount).toBeGreaterThan(0);
    }
  });

  it('drops green edges first when over the ceiling, keeping sideways and wrong edges', () => {
    const edges = [edge('green-1', 'good'), edge('green-2', 'good'), edge('side-1', 'sideways'), edge('wrong-1', 'wrong')];
    const input = inputWithEdges(edges);
    // A ceiling small enough to force dropping, but large enough that dropping green edges is enough.
    const full = applyTokenBudget(input, 1_000_000);
    if (full.kind !== 'ok') throw new Error('expected ok');
    const ceiling = full.tokenCount - 1;
    const result = applyTokenBudget(input, ceiling);
    expect(result.kind).toBe('ok');
    if (result.kind === 'ok') {
      const ids = result.input.atlas.edges.map((e) => e.id);
      expect(ids).toContain('side-1');
      expect(ids).toContain('wrong-1');
      expect(ids.length).toBeLessThan(edges.length);
    }
  });

  it('exits with the largest remaining part named when still over the ceiling after dropping every green edge', () => {
    const input = inputWithEdges([edge('wrong-1', 'wrong')]);
    const result = applyTokenBudget(input, 0);
    expect(result).toEqual({ kind: 'exceeded', largestPart: 'site model' });
  });

  it('names source files as the largest part when they dominate the input', () => {
    const atlas: Atlas = { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [], edges: [], findings: [] };
    const input: ReviewInput = { atlas, rulesPack: [], sourceFiles: [{ path: 'a.ts', text: 'x'.repeat(10_000) }] };
    const result = applyTokenBudget(input, 10);
    expect(result).toEqual({ kind: 'exceeded', largestPart: 'source files' });
  });
});
