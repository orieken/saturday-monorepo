import { driverCallName, isDriverCall } from './shared/driver-call';
import { createRule } from './shared/rule-creator';
import { readLayerGlobs, relativeFilename, resolveLayer } from '../settings/layers';
import type { SaturdaySettings } from '../settings/layers';

type MessageIds = 'driverCallInTest';
type Options = [{ allow?: string[] }];

export const testBypassesModel = createRule<Options, MessageIds>({
  name: 'test-bypasses-model',
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow a test from driving the browser itself instead of asking the model.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allow: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      driverCallInTest:
        "Move '{{ call }}' into a page, flow or element, and call that from the test instead.",
    },
  },
  defaultOptions: [{ allow: [] }],
  create(context, [{ allow = [] }]) {
    const layers = readLayerGlobs(context.settings as SaturdaySettings);
    const filename = relativeFilename(context.cwd, context.filename);
    if (resolveLayer(filename, layers) !== 'test') return {};

    return {
      CallExpression(node) {
        if (!isDriverCall(node)) return;
        const call = driverCallName(node);
        if (allow.includes(call)) return;
        context.report({ node, messageId: 'driverCallInTest', data: { call } });
      },
    };
  },
});
