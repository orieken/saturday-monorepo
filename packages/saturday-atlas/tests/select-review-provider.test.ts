import { describe, expect, it } from 'vitest';
import { selectReviewProvider } from '../src/cli';
import { AnthropicReviewProvider } from '../src/providers/anthropic-review-provider';
import { OllamaReviewProvider } from '../src/providers/ollama-review-provider';

/** @issue atlas-ai-review-ollama */
describe('selectReviewProvider', () => {
  it('defaults to the Anthropic provider', () => {
    expect(selectReviewProvider({ out: 'a.html' }, undefined)).toBeInstanceOf(AnthropicReviewProvider);
  });

  it('picks the Ollama provider for --provider ollama with a model', () => {
    expect(selectReviewProvider({ out: 'a.html', provider: 'ollama', model: 'qwen3.5:9b' }, undefined)).toBeInstanceOf(OllamaReviewProvider);
  });

  it('refuses --provider ollama without --model', () => {
    expect(selectReviewProvider({ out: 'a.html', provider: 'ollama' }, undefined)).toBe(
      '--provider ollama needs --model, for example --model qwen3.5:9b.',
    );
  });

  it('refuses an unknown provider name', () => {
    expect(selectReviewProvider({ out: 'a.html', provider: 'gpt' }, undefined)).toBe("--provider must be anthropic or ollama, not 'gpt'.");
  });
});
