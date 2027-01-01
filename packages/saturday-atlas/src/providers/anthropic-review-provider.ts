import Anthropic, { APIConnectionTimeoutError } from '@anthropic-ai/sdk';
import { loadConfig } from '@anthropic-ai/sdk/core/credentials';
import { ReviewInput, ReviewOutcome, ReviewProvider } from '../domain/review';
import { buildUserContent, RESPONSE_SCHEMA, SYSTEM_PROMPT } from '../review/review-prompt';

/** Re-exported so existing tests keep importing the request shaping from the adapter they cover. */
export { buildUserContent, findingsWithoutSourceSnippets, SYSTEM_PROMPT } from '../review/review-prompt';

/**
 * This file is the sole file in the package allowed to contain the string '@anthropic-ai/sdk' —
 * tests/review-boundary.test.ts enforces it. cli.ts is the only file allowed to construct this
 * class — see the same test.
 */
export const DEFAULT_MODEL = 'claude-opus-5-6';
/**
 * The only place this package names the credential env var — cli.ts prints this hint as-is rather
 * than naming ANTHROPIC_API_KEY itself, so tests/review-boundary.test.ts can enforce that cli.ts's
 * own source text never references it directly.
 */
export const NO_CREDENTIAL_HINT =
  'No Anthropic credential found. Set ANTHROPIC_API_KEY, or run `ant auth login`, then retry — or pass --dry-run to preview without one.';

const REQUEST_TIMEOUT_MS = 120_000;
const MAX_TOKENS = 8000;
const OUTPUT_EFFORT = 'high' as const;
/**
 * Server-side refusal fallback keeps the spec's own behavior (report without the panel, exit 4)
 * on a refusal that still comes back after a substitute model was tried — it is not a substitute
 * for that handling, just a chance to avoid needing it.
 */
const REFUSAL_FALLBACK_BETA = 'server-side-fallback-2026-07-01';

function extractText(content: { type: string; text?: string }[]): string {
  return content.find((block) => block.type === 'text')?.text ?? '';
}

function buildRequestParams(model: string, input: ReviewInput) {
  return {
    model,
    max_tokens: MAX_TOKENS,
    thinking: { type: 'adaptive' as const },
    output_config: { effort: OUTPUT_EFFORT, format: { type: 'json_schema' as const, schema: RESPONSE_SCHEMA } },
    betas: [REFUSAL_FALLBACK_BETA],
    fallbacks: 'default' as const,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user' as const, content: buildUserContent(input) }],
  };
}

/** The handful of response fields this adapter reads, decoupled from the SDK's full Message type. */
interface ReviewApiMessage {
  stop_reason: string | null;
  content: { type: string; text?: string }[];
  model: string;
  usage: { input_tokens: number };
}

function classifyMessage(message: ReviewApiMessage): ReviewOutcome {
  if (message.stop_reason === 'refusal' || message.stop_reason === 'schema_enforcement_failed') {
    return { kind: 'refused', reason: message.stop_reason };
  }
  return { kind: 'completed', responseText: extractText(message.content), model: message.model, inputTokens: message.usage.input_tokens };
}

function classifyError(error: unknown): ReviewOutcome {
  if (error instanceof APIConnectionTimeoutError) return { kind: 'unavailable', reason: 'The review request timed out.' };
  const reason = error instanceof Error ? error.message : 'The review provider returned an unknown error.';
  return { kind: 'unavailable', reason: `The review provider returned an error: ${reason}` };
}

export class AnthropicReviewProvider implements ReviewProvider {
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(model: string = DEFAULT_MODEL) {
    this.client = new Anthropic();
    this.model = model;
  }

  async hasCredential(): Promise<boolean> {
    if (process.env.ANTHROPIC_API_KEY) return true;
    try {
      return (await loadConfig()) !== null;
    } catch {
      return false;
    }
  }

  async review(input: ReviewInput): Promise<ReviewOutcome> {
    try {
      return classifyMessage(await this.sendRequest(input));
    } catch (error) {
      return classifyError(error);
    }
  }

  private async sendRequest(input: ReviewInput): Promise<ReviewApiMessage> {
    const stream = this.client.beta.messages.stream(buildRequestParams(this.model, input), { timeout: REQUEST_TIMEOUT_MS });
    return stream.finalMessage();
  }
}
