import { RuleTester } from 'eslint';
import parser from '@typescript-eslint/parser';
import { describe, it } from 'vitest';

let boundVitest = false;

type RunRule = Parameters<RuleTester['run']>[1];
type RunTests = Parameters<RuleTester['run']>[2];

export interface CreatedRuleTester {
  /**
   * Same as `RuleTester#run`, but accepts a `@typescript-eslint/utils`-built rule module:
   * ESLint's own `RuleTester.run` types its `rule` parameter against ESLint's native rule shape,
   * which a typescript-eslint rule module doesn't structurally match even though both are valid
   * ESLint rules at runtime (see src/configs/build-config.ts for the same cross-library friction).
   */
  run(name: string, rule: unknown, tests: RunTests): void;
}

/**
 * Binds ESLint's own `RuleTester` (not `@typescript-eslint/rule-tester`, see architecture-notes:
 * no rule in this slice needs type information) to Vitest's `describe`/`it` once, then returns a
 * tester preconfigured with the typescript-eslint parser. Every rule test file must call this
 * instead of importing `RuleTester` directly, or the Vitest binding silently no-ops for that file.
 */
export function createRuleTester(): CreatedRuleTester {
  if (!boundVitest) {
    RuleTester.describe = describe;
    RuleTester.it = it;
    boundVitest = true;
  }
  const tester = new RuleTester({
    languageOptions: {
      parser,
      ecmaVersion: 2022,
      sourceType: 'module',
    },
  });
  return {
    run(name, rule, tests) {
      tester.run(name, rule as RunRule, tests);
    },
  };
}
