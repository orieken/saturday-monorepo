import { buildConfig } from './build-config';
import type { SaturdayPlugin, SaturdayPresetConfig } from './build-config';
import { ALL_PRESETS_RULE_SEVERITIES, RECOMMENDED_ONLY_RULE_SEVERITIES, toSaturdayRuleEntries } from './rule-registry';

const LAYERS = {
  test: ['**/step_definitions/**', '**/*.steps.*', 'tests/**/*.spec.*'],
  model: ['lib/site/**'],
};

export function buildRecommendedConfig(plugin: SaturdayPlugin): SaturdayPresetConfig {
  return buildConfig(plugin, LAYERS, {
    ...toSaturdayRuleEntries(ALL_PRESETS_RULE_SEVERITIES),
    ...toSaturdayRuleEntries(RECOMMENDED_ONLY_RULE_SEVERITIES),
  });
}
