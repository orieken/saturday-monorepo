/**
 * The trust boundary for atlas.config.json's `name` and `path` matchers. This file must never
 * call eval, Function, require, a regex constructor, fetch, or any Node networking or
 * child-process API — `tests/config-trust-boundary.test.ts` scans this file's source text to
 * enforce it.
 */

/** Thrown for any atlas.config.json content this trust boundary rejects. Always names the field. */
export class ConfigError extends Error {}

/** Any character outside a literal segment or the '*' wildcard — rejecting regex syntax outright. */
const DISALLOWED_CHARACTERS = /[?[\]{}()+^$|\\]/;

/**
 * No real glob, path, or base-class name needs more than this. Bounds the per-rule matching cost
 * (segment/indexOf work is linear in string length) against a config whose `layers` entries use
 * adversarially long strings instead of an adversarially large count — MAX_LAYER_RULES in
 * schema.ts bounds the count, this bounds the size of each entry.
 */
export const MAX_MATCHER_LENGTH = 300;

/** `name` and `path` globs support only `*` and `**`, never a regular expression. */
export function assertSafeGlob(glob: string, field: string): void {
  if (typeof glob !== 'string' || glob.length === 0) throw new ConfigError(`${field} must be a non-empty string.`);
  if (glob.length > MAX_MATCHER_LENGTH) {
    throw new ConfigError(`${field} must be at most ${MAX_MATCHER_LENGTH} characters.`);
  }
  if (DISALLOWED_CHARACTERS.test(glob.replace(/\*/g, ''))) {
    throw new ConfigError(`${field} must be a glob using only '*' and '**' — '${glob}' is not.`);
  }
}

/** A `path` glob additionally may never leave the scanned directory. */
export function assertSafePath(glob: string, field: string): void {
  assertSafeGlob(glob, field);
  if (glob.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(glob)) {
    throw new ConfigError(`${field} must be a relative path, not absolute: '${glob}'.`);
  }
  if (glob.split('/').includes('..')) {
    throw new ConfigError(`${field} must not contain '..': '${glob}'.`);
  }
}

/**
 * Segment-wise `*`/`**` matching, with no regex engine. A failed (patternIndex, valueIndex) state
 * is memoized so a config with several `**` segments against a deep path stays bounded — not the
 * exponential blow-up naive `**` backtracking would produce.
 */
export function matchGlob(glob: string, value: string): boolean {
  const pattern = glob.split('/');
  const segments = value.split('/');
  return matchSegments(pattern, 0, segments, 0, new Set());
}

function matchSegments(pattern: string[], pi: number, value: string[], vi: number, failed: Set<string>): boolean {
  const key = `${pi}:${vi}`;
  if (failed.has(key)) return false;
  const result = matchAt(pattern, pi, value, vi, failed);
  if (!result) failed.add(key);
  return result;
}

function matchAt(pattern: string[], pi: number, value: string[], vi: number, failed: Set<string>): boolean {
  if (pi === pattern.length) return vi === value.length;
  const segment = pattern[pi];
  if (segment === '**') {
    for (let skip = vi; skip <= value.length; skip += 1) {
      if (matchSegments(pattern, pi + 1, value, skip, failed)) return true;
    }
    return false;
  }
  return vi < value.length && matchesSegmentGlob(segment, value[vi]) && matchSegments(pattern, pi + 1, value, vi + 1, failed);
}

/** A single path segment's own glob, e.g. `*Page` or `pages` — `*` may appear more than once. */
function matchesSegmentGlob(segment: string, value: string): boolean {
  const parts = segment.split('*');
  if (parts.length === 1) return value === segment;
  let position = 0;
  parts.forEach((part, index) => {
    if (position < 0) return;
    if (index === 0) {
      position = value.startsWith(part) ? part.length : -1;
      return;
    }
    if (index === parts.length - 1) {
      position = value.slice(position).endsWith(part) ? value.length : -1;
      return;
    }
    const found = value.indexOf(part, position);
    position = found === -1 ? -1 : found + part.length;
  });
  return position >= 0;
}
