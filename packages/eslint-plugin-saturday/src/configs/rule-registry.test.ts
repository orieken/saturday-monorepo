import { describe, expect, it } from 'vitest';
import { rules } from '../rules';
import { ALL_PRESETS_RULE_SEVERITIES, RECOMMENDED_ONLY_RULE_SEVERITIES, toSaturdayRuleEntries } from './rule-registry';

describe('rule registry', () => {
  it('covers every shipped rule in exactly one severity table', () => {
    const allKeys = Object.keys(ALL_PRESETS_RULE_SEVERITIES);
    const recommendedOnlyKeys = Object.keys(RECOMMENDED_ONLY_RULE_SEVERITIES);
    const overlap = allKeys.filter((key) => recommendedOnlyKeys.includes(key));

    expect(overlap).toEqual([]);
    expect([...allKeys, ...recommendedOnlyKeys].sort()).toEqual(Object.keys(rules).sort());
  });

  it('prefixes every entry with saturday/', () => {
    const entries = toSaturdayRuleEntries({ 'test-bypasses-model': 'error' });
    expect(entries).toEqual({ 'saturday/test-bypasses-model': 'error' });
  });
});
