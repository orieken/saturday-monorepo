import packageJson from '../package.json';

/**
 * Read from package.json via a static import, not `fs.readFileSync`, so tsup inlines the values
 * at build time and the published dist/ has no runtime dependency on package.json's location.
 */
export const PLUGIN_NAME = packageJson.name;
export const PLUGIN_VERSION = packageJson.version;
