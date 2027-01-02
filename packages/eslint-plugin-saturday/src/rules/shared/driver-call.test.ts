import { parse } from '@typescript-eslint/typescript-estree';
import type { TSESTree } from '@typescript-eslint/utils';
import { describe, expect, it } from 'vitest';
import { driverCallName, isDriverCall } from './driver-call';

/** Every test case here is a single expression statement: `<call>;`. */
function firstCallExpression(code: string): TSESTree.CallExpression {
  const ast = parse(code, { range: false, loc: false });
  const statement = ast.body[0] as TSESTree.ExpressionStatement;
  return statement.expression as TSESTree.CallExpression;
}

/**
 * @issue eslint-plugin-saturday-core
 * @ac a driver call is a call whose receiver is page, this.page, cy or browser, or a bare $ or $$
 *     call; a call on this.locator or another element's locator is not a driver call.
 */
describe('isDriverCall', () => {
  it.each([
    ['page.goto("/login")', true],
    ['this.page.goto("/login")', true],
    ['cy.get("#id")', true],
    ['browser.pause(500)', true],
    ['$("#id")', true],
    ['$$("#id")', true],
  ])('treats %s as a driver call', (code, expected) => {
    expect(isDriverCall(firstCallExpression(code))).toBe(expected);
  });

  it.each([
    ['this.locator.click()', false],
    ['card.getByRole("button")', false],
    ['element.click()', false],
    ['page["goto"]("/login")', false],
    ['(getDriver())()', false],
  ])('does not treat %s as a driver call', (code, expected) => {
    expect(isDriverCall(firstCallExpression(code))).toBe(expected);
  });
});

describe('driverCallName', () => {
  it('names a bare call by its identifier', () => {
    expect(driverCallName(firstCallExpression('$("#id")'))).toBe('$');
  });

  it('names a member call as receiver.method', () => {
    expect(driverCallName(firstCallExpression('page.goto("/login")'))).toBe('page.goto');
  });

  it('names a this.page call with this.page as the receiver', () => {
    expect(driverCallName(firstCallExpression('this.page.goto("/login")'))).toBe('this.page.goto');
  });

  it('names an unrecognized callee shape as empty', () => {
    expect(driverCallName(firstCallExpression('page["goto"]("/login")'))).toBe('');
  });
});
