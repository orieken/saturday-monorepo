export const REDACTED = '[redacted]';

/**
 * Token- or key-shaped strings, compiled once at module load (not per file) since redact() runs
 * once per --include-source file. Named provider prefixes first, then generic fallbacks for a
 * long secret literal assigned to a key/token/secret/password-named variable or header.
 */
const TOKEN_PATTERNS: RegExp[] = [
  /sk-ant-[A-Za-z0-9_-]{10,}/g,
  /sk-[A-Za-z0-9]{20,}/g,
  /ghp_[A-Za-z0-9]{36}/g,
  /gh[oprsu]_[A-Za-z0-9]{36}/g,
  /AKIA[0-9A-Z]{16}/g,
  /xox[baprs]-[A-Za-z0-9-]{10,}/g,
  /Bearer\s+[A-Za-z0-9_\-.]{16,}/g,
  /(["']?(?:api[_-]?key|secret|token|password)["']?\s*[:=]\s*["'])[A-Za-z0-9_\-.]{12,}(["'])/gi,
];

export interface RedactResult {
  text: string;
  count: number;
}

/** Replaces every token/key-shaped match with REDACTED, counting occurrences across all patterns. */
export function redact(text: string): RedactResult {
  let count = 0;
  let result = text;
  for (const pattern of TOKEN_PATTERNS) {
    result = result.replace(pattern, (...match) => {
      count += 1;
      // The generic key/secret/token pattern captures surrounding quotes; keep them, redact the value.
      return match.length > 3 && typeof match[1] === 'string' && typeof match[2] === 'string'
        ? `${match[1]}${REDACTED}${match[2]}`
        : REDACTED;
    });
  }
  return { text: result, count };
}
