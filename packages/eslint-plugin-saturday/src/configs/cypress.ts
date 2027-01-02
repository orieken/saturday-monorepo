import { buildConfig } from './build-config';
import type { SaturdayPlugin, SaturdayPresetConfig } from './build-config';
import { ALL_PRESETS_RULE_SEVERITIES, toSaturdayRuleEntries } from './rule-registry';

const LAYERS = {
  test: ['cypress/e2e/**', '**/*.cy.*'],
  model: ['cypress/pages/**', 'cypress/support/commands.*'],
};

export function buildCypressConfig(plugin: SaturdayPlugin): SaturdayPresetConfig {
  return buildConfig(plugin, LAYERS, toSaturdayRuleEntries(ALL_PRESETS_RULE_SEVERITIES));
}
