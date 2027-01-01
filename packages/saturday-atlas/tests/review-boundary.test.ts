import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../src');
const SDK_SPECIFIER = '@anthropic-ai/sdk';
const CONSTRUCTOR_CALL = 'new AnthropicReviewProvider(';

function allSourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return allSourceFiles(full);
    return entry.endsWith('.ts') ? [relative(SRC, full)] : [];
  });
}

const FILES = allSourceFiles(SRC);
const ADAPTER = 'providers/anthropic-review-provider.ts';
const CLI = 'cli.ts';

function textOf(relativePath: string): string {
  return readFileSync(resolve(SRC, relativePath), 'utf8');
}

describe('only the Anthropic adapter imports the provider SDK', () => {
  it.each(FILES.filter((file) => file !== ADAPTER))('%s does not reference the Anthropic SDK', (file) => {
    expect(textOf(file)).not.toContain(SDK_SPECIFIER);
  });

  it('the adapter itself does import the Anthropic SDK', () => {
    expect(textOf(ADAPTER)).toContain(SDK_SPECIFIER);
  });
});

describe('only cli.ts constructs the Anthropic adapter', () => {
  it.each(FILES.filter((file) => file !== CLI))('%s does not construct new AnthropicReviewProvider(', (file) => {
    expect(textOf(file)).not.toContain(CONSTRUCTOR_CALL);
  });

  it('cli.ts does construct the adapter', () => {
    expect(textOf(CLI)).toContain(CONSTRUCTOR_CALL);
  });
});

describe('cli.ts never names the credential env var — it asks ReviewProvider.hasCredential() instead', () => {
  it('cli.ts source text contains no ANTHROPIC_API_KEY reference', () => {
    expect(textOf(CLI)).not.toContain('ANTHROPIC_API_KEY');
  });
});

describe('the adapter sets an explicit timeout and writes no hand-rolled retry loop', () => {
  const text = textOf(ADAPTER);

  it('configures a timeout for its one network call', () => {
    expect(text).toContain('timeout');
  });

  it('contains no for/while loop that could be a hand-rolled retry', () => {
    expect(/\b(for|while)\s*\(/.test(text)).toBe(false);
  });
});
