import { ESLintUtils } from '@typescript-eslint/utils';

const README_BASE_URL =
  'https://github.com/orieken/saturday-monorepo/blob/main/packages/eslint-plugin-saturday/README.md';

/**
 * Every rule file must import and use this, never `ESLintUtils.RuleCreator` directly, so
 * `meta.docs.url` is built once from one README-anchor template instead of per rule.
 */
export const createRule = ESLintUtils.RuleCreator((ruleName) => `${README_BASE_URL}#${ruleName}`);
