import { rules } from '../rules';

type RuleId = keyof typeof rules;
type Severity = 'error' | 'warn';

/** Turned on, at this severity, in every preset. Slice 2's site-file-names goes in the other table. */
export const ALL_PRESETS_RULE_SEVERITIES: Partial<Record<RuleId, Severity>> = {
  'test-bypasses-model': 'error',
  'assertion-in-model': 'error',
};

/** Turned on, at this severity, in `recommended` only. Empty this slice. */
export const RECOMMENDED_ONLY_RULE_SEVERITIES: Partial<Record<RuleId, Severity>> = {};

/** Prefixes a severity table's keys with `saturday/`, the id a flat-config `rules` block needs. */
export function toSaturdayRuleEntries(
  severities: Partial<Record<RuleId, Severity>>,
): Record<string, Severity> {
  const entries: Record<string, Severity> = {};
  for (const [ruleId, severity] of Object.entries(severities)) {
    entries[`saturday/${ruleId}`] = severity as Severity;
  }
  return entries;
}
