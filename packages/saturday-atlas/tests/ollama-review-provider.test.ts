import { describe, expect, it } from 'vitest';
import { Atlas, Finding } from '../src/domain/model';
import { ReviewInput } from '../src/domain/review';
import { buildOllamaRequestBody, FetchFunction, OllamaReviewProvider } from '../src/providers/ollama-review-provider';
import { RESPONSE_SCHEMA, SYSTEM_PROMPT } from '../src/review/review-prompt';

/**
 * @issue atlas-ai-review-ollama
 * Every test injects a fake fetch, so none needs Ollama running and none touches the network.
 */
const FINDING: Finding = {
  id: 'f1',
  rule: 'hard-wait',
  severity: 'warning',
  message: 'Uses a fixed wait',
  nodeIds: [],
  file: 'a.page.ts',
  line: 3,
  snippet: "await page.waitForTimeout(1000); const key = 'sk-ant-api03-should-never-leave';",
};

function reviewInput(): ReviewInput {
  const atlas: Atlas = { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [], edges: [], findings: [FINDING] };
  return { atlas, rulesPack: [], sourceFiles: [] };
}

interface RecordedCall {
  url: string;
  init: RequestInit;
}

function fakeFetch(status: number, body: unknown, calls: RecordedCall[] = []): FetchFunction {
  return async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  };
}

describe('buildOllamaRequestBody', () => {
  /** @ac the reply is constrained to the review schema, not left to the model */
  it('asks /api/chat for the review schema through format, with streaming off', () => {
    const body = buildOllamaRequestBody('qwen3.5:9b', reviewInput());
    expect(body.format).toBe(RESPONSE_SCHEMA);
    expect(body.stream).toBe(false);
    expect(body.model).toBe('qwen3.5:9b');
  });

  /** @ac the ~8.5k-token demo input fits: Ollama truncates silently past its default context */
  it('sets a context window larger than the demo input', () => {
    expect(buildOllamaRequestBody('m', reviewInput()).options.num_ctx).toBeGreaterThanOrEqual(16_384);
  });

  /** @ac the same system prompt and snippet-free site model as the Anthropic adapter */
  it('sends the shared system prompt and never a finding snippet', () => {
    const body = buildOllamaRequestBody('m', reviewInput());
    expect(body.messages[0]).toEqual({ role: 'system', content: SYSTEM_PROMPT });
    expect(JSON.stringify(body)).not.toContain('sk-ant-api03-should-never-leave');
    expect(JSON.stringify(body)).not.toContain('waitForTimeout');
  });
});

describe('OllamaReviewProvider.review', () => {
  it('posts to <host>/api/chat once', async () => {
    const calls: RecordedCall[] = [];
    const provider = new OllamaReviewProvider('m', 'http://ollama.test:11434/', fakeFetch(200, { message: { content: '{}' } }, calls));
    await provider.review(reviewInput());
    expect(calls.map((call) => call.url)).toEqual(['http://ollama.test:11434/api/chat']);
    expect(calls[0].init.method).toBe('POST');
    expect(calls[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it('returns the message content, model and prompt token count as a completed outcome', async () => {
    const reply = { model: 'qwen3.5:9b', message: { content: '{"summary":"s","verdicts":[],"rankedChanges":[]}' }, prompt_eval_count: 8412 };
    const provider = new OllamaReviewProvider('qwen3.5:9b', 'http://h', fakeFetch(200, reply));
    expect(await provider.review(reviewInput())).toEqual({
      kind: 'completed',
      responseText: reply.message.content,
      model: 'qwen3.5:9b',
      inputTokens: 8412,
    });
  });

  it('reports a model Ollama does not have as unavailable, with its status and message', async () => {
    const provider = new OllamaReviewProvider('nope', 'http://h', fakeFetch(404, { error: "model 'nope' not found" }));
    expect(await provider.review(reviewInput())).toEqual({
      kind: 'unavailable',
      reason: "The review provider returned an error: 404 model 'nope' not found",
    });
  });

  it('reports an unreachable server as unavailable and names the host it tried', async () => {
    const refused: FetchFunction = async () => {
      throw new TypeError('fetch failed');
    };
    const outcome = await new OllamaReviewProvider('m', 'http://localhost:11434', refused).review(reviewInput());
    expect(outcome).toEqual({
      kind: 'unavailable',
      reason: 'The review provider returned an error: fetch failed (is Ollama running at http://localhost:11434?)',
    });
  });

  it('reports a timeout as unavailable', async () => {
    const timedOut: FetchFunction = async () => {
      throw new DOMException('The operation timed out.', 'TimeoutError');
    };
    expect(await new OllamaReviewProvider('m', 'http://h', timedOut).review(reviewInput())).toEqual({
      kind: 'unavailable',
      reason: 'The review request timed out.',
    });
  });

  it('needs no credential', async () => {
    expect(await new OllamaReviewProvider('m').hasCredential()).toBe(true);
  });
});
