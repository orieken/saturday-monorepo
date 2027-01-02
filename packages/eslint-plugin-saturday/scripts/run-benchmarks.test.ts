import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { rules } from '../src/rules';

// This package's own benchmark harness runs against the built dist/ (see run-benchmarks.mjs),
// so this test reads the real expected.json files directly instead, to check the gated id set
// without requiring a prior build.
const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const atlasBenchmarksRoot = join(packageRoot, '..', 'saturday-atlas', 'benchmarks');

describe('benchmark gating', () => {
  it('gates exactly the slice-1a ids mapped to test-bypasses-model and assertion-in-model', () => {
    const suites = readdirSync(atlasBenchmarksRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(atlasBenchmarksRoot, entry.name, 'expected.json')))
      .map((entry) => entry.name);

    const gatedRuleIds = new Set(Object.keys(rules));
    const allIds = suites.flatMap((suite) => {
      const spec = JSON.parse(readFileSync(join(atlasBenchmarksRoot, suite, 'expected.json'), 'utf8'));
      return spec.expected
        .filter((expectation: { rule: string; proposed?: boolean }) => gatedRuleIds.has(expectation.rule) && !expectation.proposed)
        .map((expectation: { id: string }) => expectation.id);
    });

    expect(allIds.sort()).toEqual(
      ['AG-1', 'AG-2', 'AG-3', 'AG-4', 'AG-5', 'CY-4', 'CY-7', 'PW-4', 'PW-7', 'UN-1', 'UN-2', 'WD-4', 'WD-7'].sort(),
    );
  });
});
