import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import packageJson from '../package.json';
import plugin from './index';

describe('plugin', () => {
  it('reads meta.name and meta.version from package.json', () => {
    expect(plugin.meta).toEqual({ name: packageJson.name, version: packageJson.version });
  });

  it('exports rules and every preset config', () => {
    expect(Object.keys(plugin.rules ?? {}).sort()).toEqual(['assertion-in-model', 'test-bypasses-model']);
    expect(Object.keys(plugin.configs ?? {}).sort()).toEqual(['cypress', 'page-object', 'recommended', 'webdriverio']);
  });

  it('does not throw ESLint\'s duplicate-plugin-definition error when two presets are composed', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      baseConfig: [
        ...(Array.isArray(plugin.configs?.recommended) ? plugin.configs.recommended : [plugin.configs?.recommended]),
        ...(Array.isArray(plugin.configs?.cypress) ? plugin.configs.cypress : [plugin.configs?.cypress]),
      ],
    });

    await expect(eslint.lintText('', { filePath: 'irrelevant.ts' })).resolves.toBeDefined();
  });
});
