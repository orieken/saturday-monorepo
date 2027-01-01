import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname, '../src');

function fileText(relative: string): string {
  return readFileSync(resolve(SRC, relative), 'utf8');
}

function importSpecifiers(text: string): string[] {
  return [...text.matchAll(/(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
}

describe('domain layer never imports outward', () => {
  it.each(readdirSync(resolve(SRC, 'domain')))('domain/%s imports nothing from scan/, config/, report/ or cli.ts', (file) => {
    const specifiers = importSpecifiers(fileText(`domain/${file}`));
    specifiers.forEach((specifier) => {
      expect(specifier).not.toMatch(/\.\.\/(scan|config|report)\//);
      expect(specifier).not.toMatch(/\.\.\/cli/);
    });
  });
});

describe('config layer never touches the filesystem or network outside init.ts', () => {
  const DISALLOWED = ['node:fs', 'node:net', 'node:http', 'node:child_process'];

  it.each(readdirSync(resolve(SRC, 'config')).filter((file) => file !== 'init.ts'))('config/%s imports no node:fs/net/http/child_process', (file) => {
    const text = fileText(`config/${file}`);
    DISALLOWED.forEach((specifier) => expect(text).not.toContain(specifier));
  });
});

describe('review use-case layer stays pure: no SDK, no adapter, no filesystem or network', () => {
  const DISALLOWED = ['@anthropic-ai/sdk', '../providers/', 'node:fs', 'node:net', 'node:http', 'node:child_process'];

  it.each(readdirSync(resolve(SRC, 'review')))('review/%s imports none of the forbidden specifiers', (file) => {
    const text = fileText(`review/${file}`);
    DISALLOWED.forEach((specifier) => expect(text).not.toContain(specifier));
  });
});
