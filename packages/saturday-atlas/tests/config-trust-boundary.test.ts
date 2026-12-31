import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const FORBIDDEN = ['eval(', 'new Function(', 'new RegExp(', 'require(', 'fetch(', 'node:net', 'node:http', 'node:child_process'];

describe('config trust boundary', () => {
  it.each(['src/config/schema.ts', 'src/config/matchers.ts'])('%s contains no eval/Function/RegExp/require/fetch/network call', (relative) => {
    const text = readFileSync(resolve(__dirname, '..', relative), 'utf8');
    FORBIDDEN.forEach((token) => expect(text).not.toContain(token));
  });
});
