import { ReviewInput, ReviewOutcome, ReviewProvider } from '../domain/review';
import { buildUserContent, RESPONSE_SCHEMA, SYSTEM_PROMPT } from '../review/review-prompt';

/**
 * Reviews with a model served by a local Ollama. It calls Ollama's own /api/chat, not its
 * Anthropic-compatible /v1/messages: /api/chat constrains the reply to RESPONSE_SCHEMA through
 * its `format` field, while /v1/messages accepts output_config.format and ignores it (a local
 * model then answers in Markdown, which validate-output cannot parse).
 *
 * Only cli.ts constructs this class — tests/review-boundary.test.ts enforces it.
 */
export const DEFAULT_OLLAMA_HOST = 'http://localhost:11434';

/** Local models are slow on an ~8.5k-token input: a 9B model took ~145 s on an M3 Max. */
const REQUEST_TIMEOUT_MS = 600_000;
/**
 * Ollama's default context window is a few thousand tokens and it truncates silently past it.
 * 32k covers the default 150k-token ceiling's typical real input (~8.5k for the demo shop) with
 * room for source files; a larger --max-input-tokens input may still be cut by the server.
 */
const CONTEXT_WINDOW_TOKENS = 32_768;

export type FetchFunction = (url: string, init: RequestInit) => Promise<Response>;

/** The handful of /api/chat response fields this adapter reads. */
interface OllamaChatResponse {
  model?: string;
  message?: { content?: string };
  prompt_eval_count?: number;
  error?: string;
}

/** Exported for tests/ollama-request-shape.test.ts only — never sends anything itself. */
export function buildOllamaRequestBody(model: string, input: ReviewInput) {
  return {
    model,
    stream: false,
    format: RESPONSE_SCHEMA,
    options: { num_ctx: CONTEXT_WINDOW_TOKENS },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserContent(input) },
    ],
  };
}

function describeError(error: unknown, host: string): string {
  if (error instanceof Error && error.name === 'TimeoutError') return 'The review request timed out.';
  const reason = error instanceof Error ? error.message : 'unknown error';
  return `The review provider returned an error: ${reason} (is Ollama running at ${host}?)`;
}

async function classifyResponse(response: Response, requestedModel: string): Promise<ReviewOutcome> {
  const body = (await response.json()) as OllamaChatResponse;
  if (!response.ok) {
    return { kind: 'unavailable', reason: `The review provider returned an error: ${response.status} ${body.error ?? ''}`.trim() };
  }
  return {
    kind: 'completed',
    responseText: body.message?.content ?? '',
    model: body.model ?? requestedModel,
    inputTokens: body.prompt_eval_count ?? 0,
  };
}

export class OllamaReviewProvider implements ReviewProvider {
  constructor(
    private readonly model: string,
    private readonly host: string = DEFAULT_OLLAMA_HOST,
    private readonly fetchFunction: FetchFunction = fetch,
  ) {}

  /** A local Ollama needs no credential; an unreachable server surfaces as 'unavailable'. */
  async hasCredential(): Promise<boolean> {
    return true;
  }

  async review(input: ReviewInput): Promise<ReviewOutcome> {
    try {
      const response = await this.fetchFunction(`${this.host.replace(/\/$/, '')}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildOllamaRequestBody(this.model, input)),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      return await classifyResponse(response, this.model);
    } catch (error) {
      return { kind: 'unavailable', reason: describeError(error, this.host) };
    }
  }
}
