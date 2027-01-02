import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/domain/model';
import { ReviewInput, ReviewOutcome, ReviewProvider } from '../src/domain/review';
import { runReview } from '../src/review/run-review';

function fakeProvider(review: (input: ReviewInput) => Promise<ReviewOutcome>): ReviewProvider {
  return { hasCredential: async () => true, review };
}

function emptyInput(): ReviewInput {
  const atlas: Atlas = { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [{ id: 'n1', name: 'N', kind: 'page', file: 'f.ts', line: 1, isExternal: false, elements: [], lineCount: 1, publicMemberCount: 0 }], edges: [], findings: [] };
  return { atlas, rulesPack: [], sourceFiles: [] };
}

const COMPLETED_RESPONSE = JSON.stringify({ summary: 'All good.', verdicts: [{ ruleId: 'wrong-direction', status: 'pass', evidence: ['n1'] }], rankedChanges: [] });

describe('runReview', () => {
  it('returns a reviewed result with the validated review on a completed outcome', async () => {
    const provider = fakeProvider(async () => ({ kind: 'completed', responseText: COMPLETED_RESPONSE, model: 'claude-opus-5-6', inputTokens: 42 }));
    const result = await runReview(emptyInput(), provider);
    expect(result).toEqual({
      kind: 'reviewed',
      review: expect.objectContaining({ summary: 'All good.', model: 'claude-opus-5-6', inputTokens: 42, droppedClaimCount: 0 }),
    });
  });

  it('passes a refusal straight through', async () => {
    const provider = fakeProvider(async () => ({ kind: 'refused', reason: 'refusal' }));
    expect(await runReview(emptyInput(), provider)).toEqual({ kind: 'refused', reason: 'refusal' });
  });

  it('passes a schema_enforcement_failed refusal straight through', async () => {
    const provider = fakeProvider(async () => ({ kind: 'refused', reason: 'schema_enforcement_failed' }));
    expect(await runReview(emptyInput(), provider)).toEqual({ kind: 'refused', reason: 'schema_enforcement_failed' });
  });

  it('passes an unavailable outcome (timeout or provider error) straight through', async () => {
    const provider = fakeProvider(async () => ({ kind: 'unavailable', reason: 'The review request timed out.' }));
    expect(await runReview(emptyInput(), provider)).toEqual({ kind: 'unavailable', reason: 'The review request timed out.' });
  });

  it('treats an unparseable completed response as unavailable rather than throwing', async () => {
    const provider = fakeProvider(async () => ({ kind: 'completed', responseText: 'not json', model: 'claude-opus-5-6', inputTokens: 1 }));
    const result = await runReview(emptyInput(), provider);
    expect(result.kind).toBe('unavailable');
  });
});
