import parser from '@typescript-eslint/parser';

export interface PresetLayerDefaults {
  test: string[];
  model: string[];
}

/**
 * A loosely-typed stand-in for `ESLint.Plugin` / `Linter.Config`. ESLint's own flat-config types
 * expect `rules` to satisfy its newer `RuleDefinition` generic, which `@typescript-eslint/utils`'s
 * `RuleModule` type doesn't structurally match (different `context` shape) even though both are
 * valid ESLint rule modules at runtime. Typing our own plugin object loosely here avoids that
 * cross-library generic mismatch without affecting runtime behavior.
 */
export interface SaturdayPlugin {
  meta: { name: string; version: string };
  rules: Record<string, unknown>;
  configs: Record<string, unknown>;
}

/** Every extension a rule in this package parses — plain JS included, per the spec's edge case. */
const LINTED_FILES = ['**/*.js', '**/*.mjs', '**/*.cjs', '**/*.ts', '**/*.mts', '**/*.cts'];

export interface SaturdayPresetConfig {
  files: string[];
  plugins: { saturday: SaturdayPlugin };
  languageOptions: { parser: typeof parser };
  settings: { saturday: { layers: PresetLayerDefaults } };
  rules: Record<string, 'error' | 'warn'>;
}

/**
 * Builds one preset's flat-config object. `plugin` must be the same object reference across every
 * preset (see src/index.ts) — ESLint's flat-config loader throws when two configs in one array
 * register different object identities under the same plugin key. `files` must be set explicitly:
 * ESLint 9 flat config only lints extensions a config object declares via `files`, and `.ts` isn't
 * one of its own built-in defaults.
 */
export function buildConfig(
  plugin: SaturdayPlugin,
  layers: PresetLayerDefaults,
  ruleSeverities: Record<string, 'error' | 'warn'>,
): SaturdayPresetConfig {
  return {
    files: LINTED_FILES,
    plugins: { saturday: plugin },
    languageOptions: { parser },
    settings: { saturday: { layers } },
    rules: ruleSeverities,
  };
}
