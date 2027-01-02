import { buildConfig } from './build-config';
import type { SaturdayPlugin, SaturdayPresetConfig } from './build-config';
import { ALL_PRESETS_RULE_SEVERITIES, toSaturdayRuleEntries } from './rule-registry';

const LAYERS = {
  test: ['**/*.spec.*', '**/*.test.*'],
  model: ['**/pages/**', '**/*Page.*', '**/flows/**'],
};

export function buildPageObjectConfig(plugin: SaturdayPlugin): SaturdayPresetConfig {
  return buildConfig(plugin, LAYERS, toSaturdayRuleEntries(ALL_PRESETS_RULE_SEVERITIES));
}
