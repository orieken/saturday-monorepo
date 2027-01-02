import { describe, expect, it } from 'vitest';
import { REDACTED, redact } from '../src/review/redact';

describe('redact', () => {
  it('replaces an Anthropic-shaped API key with [redacted] and counts one replacement', () => {
    const { text, count } = redact("const key = 'sk-ant-api03-abcdefghijklmnop';");
    expect(text).toBe(`const key = '${REDACTED}';`);
    expect(count).toBe(1);
  });

  it('replaces a GitHub personal access token', () => {
    const { text, count } = redact('token: ghp_abcdefghijklmnopqrstuvwxyz0123456789');
    expect(text).toBe(`token: ${REDACTED}`);
    expect(count).toBe(1);
  });

  it('replaces an AWS access key id', () => {
    const { text, count } = redact('AKIAABCDEFGHIJKLMNOP');
    expect(text).toBe(REDACTED);
    expect(count).toBe(1);
  });

  it('counts each occurrence separately across multiple matches', () => {
    const { text, count } = redact('sk-ant-api03-aaaaaaaaaaaa and sk-ant-api03-bbbbbbbbbbbb');
    expect(text).toBe(`${REDACTED} and ${REDACTED}`);
    expect(count).toBe(2);
  });

  it('leaves ordinary source text untouched', () => {
    const source = "export class CartPage extends BasePage {}\nconst total = price * quantity;";
    const { text, count } = redact(source);
    expect(text).toBe(source);
    expect(count).toBe(0);
  });

  it('is case-insensitive for a generic apiKey-assigned secret literal', () => {
    const { text, count } = redact('apiKey: "abcdefghijklmnopqrstuvwx"');
    expect(text).toBe(`apiKey: "${REDACTED}"`);
    expect(count).toBe(1);
  });
});
