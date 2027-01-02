import { describe, expect, it } from 'vitest';
import { assertSafeGlob, assertSafePath, ConfigError, MAX_MATCHER_LENGTH, matchGlob } from '../src/config/matchers';

describe('matchGlob', () => {
  it.each([
    ['*Page', 'CartPage', true],
    ['*Page', 'PageFactory', false],
    ['*Actions', 'CartActions', true],
    ['**/pages/**', 'lib/pages/cart.page.ts', true],
    ['**/pages/**', 'lib/flows/cart.actions.ts', false],
    ['**/components/**', 'lib/components/cart-summary.component.ts', true],
    ['pages/*.ts', 'pages/cart.ts', true],
    ['pages/*.ts', 'pages/nested/cart.ts', false],
    ['**', 'anything/at/all.ts', true],
    ['a*b*c', 'a123b456c', true],
    ['a*b*c', 'a123bc', true],
    ['a*b*c', 'a123b456', false],
  ] as const)('matchGlob(%s, %s) is %s', (glob, value, expected) => {
    expect(matchGlob(glob, value)).toBe(expected);
  });

  it('stays bounded against several `**` segments matched against a deep path', () => {
    const glob = '**/a/**/b/**/c/**/d/**/e/**';
    const deepPath = Array.from({ length: 60 }, (_, i) => `seg${i}`).join('/');
    const start = performance.now();
    const result = matchGlob(glob, deepPath);
    expect(performance.now() - start).toBeLessThan(200);
    expect(result).toBe(false);
  });
});

describe('assertSafeGlob', () => {
  it.each(['*Page', '**', 'pages/*.ts', '**/pages/**'])('accepts %s', (glob) => {
    expect(() => assertSafeGlob(glob, 'field')).not.toThrow();
  });

  it.each(['[Pp]age', 'Page(1)', 'Page$', 'Page|Other', 'Pa\\ge', 'Pa{ge}'])('rejects the regex metacharacter in %s', (glob) => {
    expect(() => assertSafeGlob(glob, 'field')).toThrow(ConfigError);
  });

  it('rejects an empty glob', () => {
    expect(() => assertSafeGlob('', 'field')).toThrow(ConfigError);
  });

  it('accepts a glob at exactly the maximum length', () => {
    expect(() => assertSafeGlob('a'.repeat(MAX_MATCHER_LENGTH), 'field')).not.toThrow();
  });

  it('rejects a glob longer than the maximum length', () => {
    expect(() => assertSafeGlob('a'.repeat(MAX_MATCHER_LENGTH + 1), 'field')).toThrow(ConfigError);
  });
});

describe('assertSafePath', () => {
  it('rejects an absolute path', () => {
    expect(() => assertSafePath('/etc/passwd', 'field')).toThrow(ConfigError);
  });

  it('rejects a path containing ..', () => {
    expect(() => assertSafePath('../outside/**', 'field')).toThrow(ConfigError);
  });

  it('accepts a relative glob path', () => {
    expect(() => assertSafePath('**/pages/**', 'field')).not.toThrow();
  });
});
