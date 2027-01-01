import { describe, expect, it } from 'vitest';
import { Atlas, Finding } from '../src/domain/model';
import { buildReviewInput, MAX_SOURCE_FILES, selectSourceFilePaths } from '../src/review/build-input';

function atlasWithFindings(findings: Finding[]): Atlas {
  return { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [], edges: [], findings };
}

function errorFinding(file: string, id: string): Finding {
  return { id, rule: 'wrong-direction', severity: 'error', message: 'm', nodeIds: [], file, line: 1 };
}

describe('selectSourceFilePaths', () => {
  it('returns no paths when there are no error findings', () => {
    const atlas = atlasWithFindings([{ id: 'a', rule: 'hard-wait', severity: 'warning', message: 'm', nodeIds: [], file: 'a.page.ts', line: 1 }]);
    expect(selectSourceFilePaths(atlas)).toEqual([]);
  });

  it('ignores a non-.ts/.js file named in an error finding', () => {
    const atlas = atlasWithFindings([errorFinding('readme.md', 'a')]);
    expect(selectSourceFilePaths(atlas)).toEqual([]);
  });

  it('orders files by error-finding count descending, then path ascending on a tie', () => {
    const findings = [
      errorFinding('b.page.ts', 'b1'),
      errorFinding('b.page.ts', 'b2'),
      errorFinding('b.page.ts', 'b3'),
      errorFinding('a.page.ts', 'a1'),
      errorFinding('c.page.ts', 'c1'),
      errorFinding('d.page.ts', 'd1'),
    ];
    const atlas = atlasWithFindings(findings);
    expect(selectSourceFilePaths(atlas)).toEqual(['b.page.ts', 'a.page.ts', 'c.page.ts', 'd.page.ts']);
  });

  it('caps the result at 40 files', () => {
    const findings = Array.from({ length: 50 }, (_, i) => errorFinding(`file-${String(i).padStart(2, '0')}.ts`, `f${i}`));
    const atlas = atlasWithFindings(findings);
    const selected = selectSourceFilePaths(atlas);
    expect(selected).toHaveLength(MAX_SOURCE_FILES);
    expect(selected[0]).toBe('file-00.ts');
    expect(selected[39]).toBe('file-39.ts');
  });
});

describe('buildReviewInput', () => {
  it('assembles atlas, rules pack and source files with no transformation', () => {
    const atlas = atlasWithFindings([]);
    const rulesPack = [{ id: 'r', source: 'default', body: 'b' }];
    const sourceFiles = [{ path: 'a.ts', text: 'x' }];
    expect(buildReviewInput(atlas, rulesPack, sourceFiles)).toEqual({ atlas, rulesPack, sourceFiles });
  });
});
