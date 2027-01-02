import type { TSESLint, TSESTree } from '@typescript-eslint/utils';
import { createRule } from './shared/rule-creator';
import { readLayerGlobs, relativeFilename, resolveLayer } from '../settings/layers';
import type { SaturdaySettings } from '../settings/layers';

type MessageIds = 'assertionCallInModel' | 'assertionImportInModel';
type Options = [];

const ASSERTION_IMPORT_SOURCES = new Set(['@playwright/test', 'chai', 'node:assert']);

function isExpectCall(callee: TSESTree.Expression): boolean {
  return callee.type === 'Identifier' && callee.name === 'expect';
}

function memberPropertyName(callee: TSESTree.Expression): string | undefined {
  if (callee.type !== 'MemberExpression' || callee.computed) return undefined;
  return callee.property.type === 'Identifier' ? callee.property.name : undefined;
}

function isShouldCall(callee: TSESTree.Expression): boolean {
  return memberPropertyName(callee) === 'should';
}

function assertMethodName(callee: TSESTree.Expression): string | undefined {
  const property = memberPropertyName(callee);
  if (!property) return undefined;
  const object = (callee as TSESTree.MemberExpression).object;
  return object.type === 'Identifier' && object.name === 'assert' ? property : undefined;
}

/** `expect(`, `.should(` or `assert.*(` — the assertion call vocabulary this rule reports. */
function assertionCallName(callee: TSESTree.Expression): string | undefined {
  if (isExpectCall(callee)) return 'expect(';
  if (isShouldCall(callee)) return '.should(';
  const assertMethod = assertMethodName(callee);
  return assertMethod ? `assert.${assertMethod}(` : undefined;
}

function reportExpectImport(
  context: Readonly<TSESLint.RuleContext<MessageIds, Options>>,
  node: TSESTree.ImportDeclaration,
): void {
  if (!ASSERTION_IMPORT_SOURCES.has(String(node.source.value))) return;
  for (const specifier of node.specifiers) {
    if (specifier.type !== 'ImportSpecifier' || specifier.imported.type !== 'Identifier') continue;
    if (specifier.imported.name === 'expect') {
      context.report({ node: specifier, messageId: 'assertionImportInModel', data: { imported: 'expect' } });
    }
  }
}

export const assertionInModel = createRule<Options, MessageIds>({
  name: 'assertion-in-model',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow an assertion inside model code; return state and assert in the test.',
    },
    schema: [],
    messages: {
      assertionCallInModel: "Return the value '{{ call }}' checks, and assert it in the test instead.",
      assertionImportInModel: "Do not import '{{ imported }}' into model code; assert in the test instead.",
    },
  },
  defaultOptions: [],
  create(context) {
    const layers = readLayerGlobs(context.settings as SaturdaySettings);
    const filename = relativeFilename(context.cwd, context.filename);
    if (resolveLayer(filename, layers) !== 'model') return {};

    return {
      CallExpression(node) {
        const call = assertionCallName(node.callee);
        if (call) context.report({ node, messageId: 'assertionCallInModel', data: { call } });
      },
      ImportDeclaration(node) {
        reportExpectImport(context, node);
      },
    };
  },
});
