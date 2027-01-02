import { buildConfig } from './build-config';
import type { SaturdayPlugin, SaturdayPresetConfig } from './build-config';
import { ALL_PRESETS_RULE_SEVERITIES, toSaturdayRuleEntries } from './rule-registry';

const LAYERS = {
  test: ['test/specs/**', '**/*.e2e.*'],
  model: ['test/pageobjects/**'],
};

export function buildWebdriverioConfig(plugin: SaturdayPlugin): SaturdayPresetConfig {
  return buildConfig(plugin, LAYERS, toSaturdayRuleEntries(ALL_PRESETS_RULE_SEVERITIES));
}
