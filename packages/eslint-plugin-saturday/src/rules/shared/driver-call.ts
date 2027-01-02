import type { TSESTree } from '@typescript-eslint/utils';

const DRIVER_RECEIVER_NAMES = new Set(['page', 'cy', 'browser']);
const BARE_DRIVER_CALL_NAMES = new Set(['$', '$$']);

function isThisPage(node: TSESTree.Expression): boolean {
  return (
    node.type === 'MemberExpression' &&
    !node.computed &&
    node.object.type === 'ThisExpression' &&
    node.property.type === 'Identifier' &&
    node.property.name === 'page'
  );
}

function isDriverReceiver(node: TSESTree.Expression): boolean {
  if (node.type === 'Identifier') return DRIVER_RECEIVER_NAMES.has(node.name);
  return isThisPage(node);
}

/**
 * A driver call is a call whose receiver is `page`, `this.page`, `cy` or `browser`, or a bare
 * `$`/`$$` call. A call on `this.locator` or another element's locator is not a driver call,
 * because its receiver is that locator, not the driver itself.
 */
export function isDriverCall(node: TSESTree.CallExpression): boolean {
  const { callee } = node;
  if (callee.type === 'Identifier') return BARE_DRIVER_CALL_NAMES.has(callee.name);
  if (callee.type === 'MemberExpression' && !callee.computed) return isDriverReceiver(callee.object);
  return false;
}

/** The name used for `allow`-option matching: the bare call name, or `receiver.method`. */
export function driverCallName(node: TSESTree.CallExpression): string {
  const { callee } = node;
  if (callee.type === 'Identifier') return callee.name;
  if (
    callee.type === 'MemberExpression' &&
    !callee.computed &&
    callee.property.type === 'Identifier'
  ) {
    const receiver = callee.object.type === 'Identifier' ? callee.object.name : 'this.page';
    return `${receiver}.${callee.property.name}`;
  }
  return '';
}
