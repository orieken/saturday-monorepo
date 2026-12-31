import { describe, expect, it } from 'vitest';
import { ConfigError, MAX_MATCHER_LENGTH } from '../src/config/matchers';
import { MAX_LAYER_RULES, parseConfig } from '../src/config/schema';

describe('parseConfig', () => {
  it('parses an empty config as no preset and no layers', () => {
    expect(parseConfig('{}')).toEqual({ preset: undefined, layers: [] });
  });

  it('accepts a preset name and a _comment, and ignores the comment', () => {
    const parsed = parseConfig(JSON.stringify({ _comment: 'generated', preset: 'page-object', layers: [] }));
    expect(parsed.preset).toBe('page-object');
  });

  it('parses a layers rule for each matcher kind, recording the source', () => {
    const parsed = parseConfig(JSON.stringify({
      layers: [
        { extends: 'MyBase', layer: 'page' },
        { name: '*Widget', layer: 'partial' },
        { path: '**/steps/**', layer: 'test' },
      ],
    }));
    expect(parsed.layers).toEqual([
      { matcher: { kind: 'extends', baseClass: 'MyBase' }, layer: 'page', source: "layers[0] (extends 'MyBase')" },
      { matcher: { kind: 'name', glob: '*Widget' }, layer: 'partial', source: "layers[1] (name '*Widget')" },
      { matcher: { kind: 'path', glob: '**/steps/**' }, layer: 'test', source: "layers[2] (path '**/steps/**')" },
    ]);
  });

  it('rejects invalid JSON', () => {
    expect(() => parseConfig('{not json')).toThrow(ConfigError);
  });

  it('rejects a top-level value that is not a JSON object', () => {
    expect(() => parseConfig('[]')).toThrow(/must be a JSON object/);
  });

  it('rejects a layers entry that is not a JSON object', () => {
    expect(() => parseConfig(JSON.stringify({ layers: ['not an object'] }))).toThrow(/layers\[0\] must be a JSON object/);
  });

  it('rejects an unknown top-level key, naming it', () => {
    expect(() => parseConfig(JSON.stringify({ nonsense: true }))).toThrow(/nonsense/);
  });

  it('rejects an unknown preset name', () => {
    expect(() => parseConfig(JSON.stringify({ preset: 'cypress' }))).toThrow(ConfigError);
  });

  it('rejects an unknown layer name', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ name: '*X', layer: 'nonsense' }] }))).toThrow(/layers\[0\]\.layer/);
  });

  it('rejects an unknown key inside a layers rule', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ name: '*X', layer: 'page', extra: 1 }] }))).toThrow(/layers\[0\]/);
  });

  it('rejects a rule with no matcher', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ layer: 'page' }] }))).toThrow(/layers\[0\]/);
  });

  it('rejects a rule with two matchers', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ name: '*X', path: '**/x/**', layer: 'page' }] }))).toThrow(/layers\[0\]/);
  });

  it('rejects a name glob containing a regex metacharacter, naming the field', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ name: '[Xx]Page', layer: 'page' }] }))).toThrow(/layers\[0\]\.name/);
  });

  it('rejects an absolute path matcher, naming the field', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ path: '/etc/passwd', layer: 'page' }] }))).toThrow(/layers\[0\]\.path/);
  });

  it('rejects a path matcher containing ..', () => {
    expect(() => parseConfig(JSON.stringify({ layers: [{ path: '../outside/**', layer: 'page' }] }))).toThrow(/layers\[0\]\.path/);
  });

  it('rejects more than the maximum number of layers rules', () => {
    const layers = Array.from({ length: MAX_LAYER_RULES + 1 }, () => ({ name: '*X', layer: 'page' }));
    expect(() => parseConfig(JSON.stringify({ layers }))).toThrow(ConfigError);
  });

  it('rejects an extends matcher longer than the maximum matcher length, naming the field', () => {
    const layers = [{ extends: 'a'.repeat(MAX_MATCHER_LENGTH + 1), layer: 'page' }];
    expect(() => parseConfig(JSON.stringify({ layers }))).toThrow(/layers\[0\]\.extends/);
  });

  it('accepts an extends matcher at exactly the maximum matcher length', () => {
    const layers = [{ extends: 'a'.repeat(MAX_MATCHER_LENGTH), layer: 'page' }];
    expect(() => parseConfig(JSON.stringify({ layers }))).not.toThrow();
  });
});
