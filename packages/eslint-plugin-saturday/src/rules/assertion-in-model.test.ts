import { describe } from 'vitest';
import { assertionInModel } from './assertion-in-model';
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
 * @ac assertion-in-model reports expect(, .should(, assert.* calls, and imports of expect from
 *     @playwright/test, chai, or node:assert, inside a model-layer file.
 */
describe('assertion-in-model', () => {
  createRuleTester().run('assertion-in-model', assertionInModel, {
    valid: [
      {
        // AC: a non-assertion driver call in a model-layer file is not reported by this rule.
        code: "export class LoginPage { async signIn() { await this.page.goto('/login'); } }",
        filename: 'pages/login.page.ts',
        settings,
      },
      {
        // AC: test-layer files are not checked by this rule, even with assertion calls.
        code: "test('x', () => { expect(1).toBe(1); });",
        filename: 'tests/login.spec.ts',
        settings,
      },
      {
        // AC: an import of something other than `expect` from an assertion module is allowed.
        code: "import type { Page } from '@playwright/test';",
        filename: 'pages/login.page.ts',
        settings,
      },
      {
        // AC: a computed member call (`obj['should']()`) is not matched — out of this rule's scope.
        code: "export class LoginPage { check() { cy.url()['should']('include', '/cart'); } }",
        filename: 'pages/login.page.ts',
        settings,
      },
      {
        // AC: a callee that is neither an Identifier nor a MemberExpression is not matched.
        code: 'export class LoginPage { check() { (getMatcher())(1); } }',
        filename: 'pages/login.page.ts',
        settings,
      },
    ],
    invalid: [
      {
        // AC: an expect( call inside a model-layer file is reported.
        code: "export class LoginPage { check() { expect(this.value).toBe(1); } }",
        filename: 'pages/login.page.ts',
        settings,
        errors: [{ messageId: 'assertionCallInModel', data: { call: 'expect(' } }],
      },
      {
        // AC / benchmark CY-4: a .should( call inside a model-layer file is reported.
        code: "export const cartPage = { shouldBeOpen() { cy.url().should('include', '/cart'); } };",
        filename: 'pages/cart.page.ts',
        settings,
        errors: [{ messageId: 'assertionCallInModel', data: { call: '.should(' } }],
      },
      {
        // AC: an assert.* call inside a model-layer file is reported.
        code: "export class LoginPage { check() { assert.equal(this.value, 1); } }",
        filename: 'pages/login.page.ts',
        settings,
        errors: [{ messageId: 'assertionCallInModel', data: { call: 'assert.equal(' } }],
      },
      {
        // AC: an import of expect from @playwright/test inside a model-layer file is reported.
        code: "import { expect } from '@playwright/test';",
        filename: 'pages/login.page.ts',
        settings,
        errors: [{ messageId: 'assertionImportInModel', data: { imported: 'expect' } }],
      },
      {
        // AC / benchmark PW-4: the page object asserts instead of returning state to the test.
        code: "export class LoginPage { async signIn() { await this.page.getByRole('button').click(); await expect(this.page.getByText('Welcome back')).toBeVisible(); } }",
        filename: 'pages/login.page.ts',
        settings,
        errors: [{ messageId: 'assertionCallInModel', data: { call: 'expect(' } }],
      },
    ],
  });
});
