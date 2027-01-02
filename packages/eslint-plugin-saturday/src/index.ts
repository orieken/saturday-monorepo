import type { SaturdayPlugin } from './configs/build-config';
import { PLUGIN_NAME, PLUGIN_VERSION } from './meta';
import { rules } from './rules';
import { buildRecommendedConfig } from './configs/recommended';
import { buildPageObjectConfig } from './configs/page-object';
import { buildCypressConfig } from './configs/cypress';
import { buildWebdriverioConfig } from './configs/webdriverio';

const plugin: SaturdayPlugin = {
  meta: { name: PLUGIN_NAME, version: PLUGIN_VERSION },
  rules,
  configs: {},
};

// Assigned after `plugin` exists so every preset's flat-config object can reference this same
// object under `plugins: { saturday: plugin }` — composing two presets in one config array would
// otherwise throw ESLint's duplicate-plugin-definition error.
Object.assign(plugin.configs, {
  recommended: buildRecommendedConfig(plugin),
  'page-object': buildPageObjectConfig(plugin),
  cypress: buildCypressConfig(plugin),
  webdriverio: buildWebdriverioConfig(plugin),
});

export default plugin;
