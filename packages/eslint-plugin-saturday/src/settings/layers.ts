import { relative, sep } from 'node:path';
import { minimatch } from 'minimatch';

export type Layer = 'test' | 'model' | 'ignore' | 'other';

export interface LayerGlobs {
  test?: string[];
  model?: string[];
  ignore?: string[];
}

export interface SaturdaySettings {
  saturday?: {
    layers?: LayerGlobs;
  };
}

function matchesAny(filename: string, globs: string[] | undefined): boolean {
  return (globs ?? []).some((glob) => minimatch(filename, glob));
}

/**
 * Resolves which layer a file belongs to for layer-aware rules.
 * Precedence: `ignore` > `test` > `model` > `other`. `ignore` outranks both because it exists to
 * exempt a path (e.g. a fixture) that would otherwise match a test or model glob; between `test`
 * and `model`, `test` wins on overlap, per the spec's documented edge case.
 */
export function resolveLayer(filename: string, layers: LayerGlobs): Layer {
  if (matchesAny(filename, layers.ignore)) return 'ignore';
  if (matchesAny(filename, layers.test)) return 'test';
  if (matchesAny(filename, layers.model)) return 'model';
  return 'other';
}

/** Reads `settings.saturday.layers`, defaulting to empty glob lists when a preset sets none. */
export function readLayerGlobs(settings: SaturdaySettings): LayerGlobs {
  return settings.saturday?.layers ?? {};
}

/**
 * ESLint gives rules `context.filename` as an absolute filesystem path, but the layer globs in
 * the spec (`'tests/**\/*.spec.*'`, `'lib/site/**'`) are written relative to the project root —
 * so every rule matches against the filename relative to `context.cwd`, not the raw absolute path.
 */
export function relativeFilename(cwd: string, filename: string): string {
  return relative(cwd, filename).split(sep).join('/');
}
