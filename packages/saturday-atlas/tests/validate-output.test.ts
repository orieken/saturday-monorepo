import { describe, expect, it } from 'vitest';
import { Atlas, AtlasNode } from '../src/domain/model';
import { parseRawReviewResponse, validateReviewResponse } from '../src/review/validate-output';

function node(id: string): AtlasNode {
  return { id, name: id, kind: 'page', file: 'f.ts', line: 1, isExternal: false, elements: [], lineCount: 1, publicMemberCount: 0 };
}

function atlasWithNodes(ids: string[]): Atlas {
  return { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: ids.map(node), edges: [], findings: [] };
}

describe('parseRawReviewResponse', () => {
  it('parses a well-formed response', () => {
    const text = JSON.stringify({ summary: 's', verdicts: [{ ruleId: 'r1', status: 'pass', evidence: ['n1'] }], rankedChanges: ['c1'] });
    expect(parseRawReviewResponse(text)).toEqual({ summary: 's', verdicts: [{ ruleId: 'r1', status: 'pass', evidence: ['n1'] }], rankedChanges: ['c1'] });
  });

  it('returns undefined for text that is not JSON', () => {
    expect(parseRawReviewResponse('not json')).toBeUndefined();
  });

  it('returns undefined when a verdict has an invalid status', () => {
    const text = JSON.stringify({ summary: 's', verdicts: [{ ruleId: 'r1', status: 'maybe', evidence: [] }], rankedChanges: [] });
    expect(parseRawReviewResponse(text)).toBeUndefined();
  });

  it('returns undefined when a required field is missing', () => {
    expect(parseRawReviewResponse(JSON.stringify({ verdicts: [], rankedChanges: [] }))).toBeUndefined();
  });

  it('returns undefined when rankedChanges contains a non-string element', () => {
    const text = JSON.stringify({ summary: 's', verdicts: [], rankedChanges: ['ok', 42] });
    expect(parseRawReviewResponse(text)).toBeUndefined();
  });
});

describe('validateReviewResponse', () => {
  it('keeps a claim whose evidence node ids are all in the Atlas map', () => {
    const raw = { summary: 's', verdicts: [{ ruleId: 'r1', status: 'pass' as const, evidence: ['n1'] }], rankedChanges: [] };
    const result = validateReviewResponse(raw, atlasWithNodes(['n1']));
    expect(result.verdicts).toEqual(raw.verdicts);
    expect(result.droppedClaimCount).toBe(0);
  });

  it('drops a claim citing a node id absent from the Atlas map, keeping valid claims and counting the drop', () => {
    const raw = {
      summary: 's',
      verdicts: [
        { ruleId: 'wrong-direction', status: 'fail' as const, evidence: ['unknown-node'] },
        { ruleId: 'cycle', status: 'pass' as const, evidence: ['n1'] },
      ],
      rankedChanges: [],
    };
    const result = validateReviewResponse(raw, atlasWithNodes(['n1']));
    expect(result.verdicts).toEqual([{ ruleId: 'cycle', status: 'pass', evidence: ['n1'] }]);
    expect(result.droppedClaimCount).toBe(1);
  });

  it('caps rankedChanges at three', () => {
    const raw = { summary: 's', verdicts: [], rankedChanges: ['a', 'b', 'c', 'd'] };
    const result = validateReviewResponse(raw, atlasWithNodes([]));
    expect(result.rankedChanges).toEqual(['a', 'b', 'c']);
  });
});
