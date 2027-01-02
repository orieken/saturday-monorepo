import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

// Cucumber step definitions (features/**) and Saturday Page Objects/Flows (lib/**) never call
// test(), so the rules that assume a test() block would only ever false-positive there.
// playwright/no-skipped-test stays enabled everywhere, including here: marking a test skipped is
// a human decision (approval gate 9), never a config-relaxation decision.
const testBlockOnlyRules = {
  'playwright/expect-expect': 'off',
  'playwright/no-conditional-in-test': 'off',
  'playwright/no-focused-test': 'off',
  'playwright/no-standalone-expect': 'off',
  'playwright/prefer-hooks-in-order': 'off',
  'playwright/prefer-hooks-on-top': 'off',
  'playwright/require-top-level-describe': 'off',
  'playwright/valid-describe-callback': 'off',
  'playwright/valid-title': 'off',
};

export default [
  {
    ignores: ['features/support/snippets/ts-snippets-syntax.js'],
  },
  {
    files: ['tests/**/*.ts', 'features/**/*.ts', 'lib/**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    },
  },
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
  },
  {
    files: ['features/**/*.ts', 'lib/**/*.ts'],
    plugins: { playwright },
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      ...testBlockOnlyRules,
    },
  },
];
