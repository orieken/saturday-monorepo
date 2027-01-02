import { describe, expect, it } from 'vitest';
import { readLayerGlobs, resolveLayer } from './layers';

/**
 * @issue eslint-plugin-saturday-core
 * @ac settings.saturday.layers accepts test, model and ignore glob lists; a file matching both a
 *     test and a model glob is classified as test, and a file matching no glob is layer other.
 */
describe('resolveLayer', () => {
  const layers = {
    test: ['**/*.spec.ts'],
    model: ['**/pages/**'],
    ignore: ['**/fixtures/**'],
  };

  it('resolves a file matching only the test glob as test', () => {
    expect(resolveLayer('tests/login.spec.ts', layers)).toBe('test');
  });

  it('resolves a file matching only the model glob as model', () => {
    expect(resolveLayer('src/pages/login.page.ts', layers)).toBe('model');
  });

  it('resolves a file matching no glob as other', () => {
    expect(resolveLayer('src/utils/format.ts', layers)).toBe('other');
  });

  it('resolves a file matching both test and model globs as test, per the documented precedence', () => {
    expect(resolveLayer('pages/login.spec.ts', layers)).toBe('test');
  });

  it('resolves a file matching both ignore and test globs as ignore, so ignore can exempt a path', () => {
    expect(resolveLayer('fixtures/login.spec.ts', layers)).toBe('ignore');
  });

  it('resolves a file matching both ignore and model globs as ignore', () => {
    expect(resolveLayer('fixtures/pages/login.page.ts', layers)).toBe('ignore');
  });
});

describe('readLayerGlobs', () => {
  it('returns the configured layer globs', () => {
    const globs = { test: ['**/*.spec.ts'] };
    expect(readLayerGlobs({ saturday: { layers: globs } })).toBe(globs);
  });

  it('defaults to empty glob lists when settings.saturday.layers is absent', () => {
    expect(readLayerGlobs({})).toEqual({});
  });
});
