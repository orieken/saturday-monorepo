import { describe } from 'vitest';
import { testBypassesModel } from './test-bypasses-model';
import { createRuleTester } from '../test-utils/rule-tester';

const settings = {
  saturday: {
    layers: {
      test: ['**/*.spec.ts'],
      model: ['**/pages/**'],
    },
  },
};

/**
 * @issue eslint-plugin-saturday-core
 * @ac test-bypasses-model reports each driver call inside a test-layer file, supports an allow
 *     option to exempt specific calls, and defaults to severity error in recommended.
 */
describe('test-bypasses-model', () => {
  createRuleTester().run('test-bypasses-model', testBypassesModel, {
    valid: [
      {
        // AC: a model-call made from a test layer file, through a page object, is not a driver call.
        code: "test('logs in', async ({ page }) => { await loginPage.signIn('a', 'b'); });",
        filename: 'tests/login.spec.ts',
        settings,
      },
      {
        // AC: model-layer files are not checked by this rule, even with driver calls.
        code: "export class LoginPage { async goto() { await this.page.goto('/login'); } }",
        filename: 'pages/login.page.ts',
        settings,
      },
      {
        // AC: a file matching no test/model glob is layer 'other', and the rule skips it.
        code: "export function helper() { return page.goto('/login'); }",
        filename: 'src/helper.ts',
        settings,
      },
      {
        // AC: the allow option exempts a specific call name from being reported.
        code: "test('checks out', async ({ page }) => { await page.waitForTimeout(100); });",
        filename: 'tests/checkout.spec.ts',
        settings,
        options: [{ allow: ['page.waitForTimeout'] }],
      },
    ],
    invalid: [
      {
        // AC: a driver call (page.*) inside a test-layer file is reported.
        code: "test('logs in', async ({ page }) => { await page.goto('/login'); });",
        filename: 'tests/login.spec.ts',
        settings,
        errors: [{ messageId: 'driverCallInTest', data: { call: 'page.goto' } }],
      },
      {
        // AC: a driver call (cy.*) inside a test-layer file is reported.
        code: "it('buys an item', () => { cy.get('#item').click(); });",
        filename: 'tests/cart.spec.ts',
        settings,
        errors: [{ messageId: 'driverCallInTest', data: { call: 'cy.get' } }],
      },
      {
        // AC: a driver call (browser.*) inside a test-layer file is reported.
        code: "it('pauses', () => { browser.pause(500); });",
        filename: 'tests/wait.spec.ts',
        settings,
        errors: [{ messageId: 'driverCallInTest', data: { call: 'browser.pause' } }],
      },
      {
        // AC: a bare $ driver call inside a test-layer file is reported.
        code: "it('clicks a term box', () => { $('[data-test=terms]').click(); });",
        filename: 'tests/terms.spec.ts',
        settings,
        errors: [{ messageId: 'driverCallInTest', data: { call: '$' } }],
      },
      {
        // AC / benchmark PW-7: the test drives the browser itself instead of asking a page object.
        code: "test('terms', async ({ page }) => { await page.getByRole('checkbox', { name: 'Terms' }).uncheck(); });",
        filename: 'tests/checkout.spec.ts',
        settings,
        errors: [{ messageId: 'driverCallInTest', data: { call: 'page.getByRole' } }],
      },
      {
        // AC: the allow option exempts only the named call; any other driver call still reports.
        code: "test('checks out', async ({ page }) => { await page.waitForTimeout(100); });",
        filename: 'tests/checkout.spec.ts',
        settings,
        options: [{ allow: ['page.click'] }],
        errors: [{ messageId: 'driverCallInTest', data: { call: 'page.waitForTimeout' } }],
      },
    ],
  });
});
