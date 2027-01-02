/**
 * @issue magic-shop-playwright-lint
 * AC1: tests/** lints against eslint-plugin-playwright's flat/recommended
 * config, unmodified. features/** and lib/** use the same recommended rule
 * set with no-standalone-expect, expect-expect, and other test()-block-only
 * rules turned off, because Cucumber step definitions and Page Objects never
 * call test().
 * AC4 (warnings stay visible): playwright/no-skipped-test MUST stay enabled
 * at its recommended severity everywhere — marking a test skipped is a human
 * decision (approval gate 9), never a config-relaxation decision.
 *
 * Reads eslint.config.mjs through ESLint's own config-resolution API, not by
 * re-parsing the file — it fails the moment the config drifts from the
 * contract, without needing to run the full `lint` script and diff warning
 * counts by hand.
 */
import { test, expect } from '@playwright/test';
import { ESLint } from 'eslint';
import playwright from 'eslint-plugin-playwright';

const recommendedRules = playwright.configs['flat/recommended'].rules;
const testBlockOnlyRuleNames = [
  'playwright/expect-expect',
  'playwright/no-conditional-in-test',
  'playwright/no-focused-test',
  'playwright/no-standalone-expect',
  'playwright/prefer-hooks-in-order',
  'playwright/prefer-hooks-on-top',
  'playwright/require-top-level-describe',
  'playwright/valid-describe-callback',
  'playwright/valid-title',
];

const SEVERITY_BY_NAME: Record<string, number> = { off: 0, warn: 1, error: 2 };

function severityOf(ruleEntry: unknown): number {
  const raw = Array.isArray(ruleEntry) ? ruleEntry[0] : ruleEntry;
  return typeof raw === 'string' ? SEVERITY_BY_NAME[raw] : (raw as number);
}

async function configFor(eslint: ESLint, filePath: string) {
  const config = await eslint.calculateConfigForFile(filePath);
  return config.rules as Record<string, unknown>;
}

test.describe('eslint flat config contract (magic-shop-playwright-lint AC1, AC4)', () => {
  let eslint: ESLint;

  test.beforeAll(() => {
    eslint = new ESLint({ cwd: process.cwd() });
  });

  test('tests/** keeps every test()-block-only rule at its flat/recommended severity', async () => {
    const rules = await configFor(eslint, 'tests/example.spec.ts');
    for (const ruleName of testBlockOnlyRuleNames) {
      expect(severityOf(rules[ruleName])).toBe(severityOf(recommendedRules[ruleName]));
    }
  });

  test('features/** turns every test()-block-only rule off', async () => {
    const rules = await configFor(eslint, 'features/step_definitions/inventory.steps.ts');
    for (const ruleName of testBlockOnlyRuleNames) {
      expect(severityOf(rules[ruleName])).toBe(0);
    }
  });

  test('lib/** turns every test()-block-only rule off', async () => {
    const rules = await configFor(eslint, 'lib/site/login.page.ts');
    for (const ruleName of testBlockOnlyRuleNames) {
      expect(severityOf(rules[ruleName])).toBe(0);
    }
  });

  test('no-skipped-test stays enabled in tests/**, features/**, and lib/**', async () => {
    const [testsRules, featuresRules, libRules] = await Promise.all([
      configFor(eslint, 'tests/example.spec.ts'),
      configFor(eslint, 'features/step_definitions/inventory.steps.ts'),
      configFor(eslint, 'lib/site/login.page.ts'),
    ]);
    for (const rules of [testsRules, featuresRules, libRules]) {
      expect(severityOf(rules['playwright/no-skipped-test'])).toBeGreaterThan(0);
    }
  });
});
