/**
 * The only module that turns atlas.config.json bytes into LayerRule[]. Like matchers.ts, this
 * file must never call eval, Function, require, a regex constructor, fetch, or any Node
 * networking or child-process API — `tests/config-trust-boundary.test.ts` scans its source text
 * for it.
 */
import { LAYER_RANK, RankedNodeKind } from '../domain/model';
import { LayerRule, Matcher } from './layer-map';
import { assertSafeGlob, assertSafePath, ConfigError, MAX_MATCHER_LENGTH } from './matchers';
import { isPresetName, PRESET_NAMES, PresetName } from './presets';

export { ConfigError };

/** An untrusted config file could declare an unbounded number of rules; this caps the cost. */
export const MAX_LAYER_RULES = 500;

const TOP_LEVEL_KEYS = ['preset', 'layers', '_comment'];
const RULE_KEYS = ['extends', 'name', 'path', 'layer'];
const RANKED_LAYER_NAMES = Object.keys(LAYER_RANK);

export interface ParsedConfig {
  preset?: PresetName;
  layers: LayerRule[];
}

export function parseConfig(raw: string): ParsedConfig {
  const data = parseJson(raw);
  const obj = asObject(data, 'atlas.config.json');
  rejectUnknownKeys(obj, TOP_LEVEL_KEYS, 'atlas.config.json');
  return { preset: parsePreset(obj.preset), layers: parseLayers(obj.layers) };
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new ConfigError('atlas.config.json is not valid JSON.');
  }
}

function asObject(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ConfigError(`${field} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function rejectUnknownKeys(obj: Record<string, unknown>, allowed: string[], field: string): void {
  const unknown = Object.keys(obj).find((key) => !allowed.includes(key));
  if (unknown) throw new ConfigError(`${field} has an unknown key: '${unknown}'.`);
}

function parsePreset(value: unknown): PresetName | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string' || !isPresetName(value)) {
    throw new ConfigError(`preset must be one of ${PRESET_NAMES.join(', ')}, not '${String(value)}'.`);
  }
  return value;
}

function parseLayers(value: unknown): LayerRule[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new ConfigError('layers must be an array.');
  if (value.length > MAX_LAYER_RULES) throw new ConfigError(`layers must have at most ${MAX_LAYER_RULES} rules.`);
  return value.map((entry, index) => parseLayerRule(entry, index));
}

function parseLayerRule(entry: unknown, index: number): LayerRule {
  const field = `layers[${index}]`;
  const obj = asObject(entry, field);
  rejectUnknownKeys(obj, RULE_KEYS, field);
  const layer = parseLayer(obj.layer, field);
  const matcher = parseMatcher(obj, field);
  return { matcher, layer, source: `${field} (${matcherLabel(matcher)})` };
}

function parseLayer(value: unknown, field: string): RankedNodeKind {
  if (typeof value !== 'string' || !RANKED_LAYER_NAMES.includes(value)) {
    throw new ConfigError(`${field}.layer must be one of ${RANKED_LAYER_NAMES.join(', ')}, not '${String(value)}'.`);
  }
  return value as RankedNodeKind;
}

function parseMatcher(obj: Record<string, unknown>, field: string): Matcher {
  const present = (['extends', 'name', 'path'] as const).filter((key) => obj[key] !== undefined);
  if (present.length !== 1) throw new ConfigError(`${field} must have exactly one of 'extends', 'name' or 'path'.`);
  const [key] = present;
  const value = obj[key];
  if (typeof value !== 'string') throw new ConfigError(`${field}.${key} must be a string.`);
  if (key === 'extends') {
    if (value.length > MAX_MATCHER_LENGTH) {
      throw new ConfigError(`${field}.extends must be at most ${MAX_MATCHER_LENGTH} characters.`);
    }
    return { kind: 'extends', baseClass: value };
  }
  if (key === 'name') {
    assertSafeGlob(value, `${field}.name`);
    return { kind: 'name', glob: value };
  }
  assertSafePath(value, `${field}.path`);
  return { kind: 'path', glob: value };
}

function matcherLabel(matcher: Matcher): string {
  if (matcher.kind === 'extends') return `extends '${matcher.baseClass}'`;
  if (matcher.kind === 'name') return `name '${matcher.glob}'`;
  return `path '${matcher.glob}'`;
}
