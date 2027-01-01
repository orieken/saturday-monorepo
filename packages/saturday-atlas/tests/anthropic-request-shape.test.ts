import { describe, expect, it } from 'vitest';
import { Atlas, Finding } from '../src/domain/model';
import { ReviewInput } from '../src/domain/review';
import { buildUserContent, findingsWithoutSourceSnippets, SYSTEM_PROMPT } from '../src/providers/anthropic-review-provider';

/**
 * buildUserContent/findingsWithoutSourceSnippets are pure string/data shaping — no SDK client is
 * constructed and no network call happens, so this needs no credential and makes no request,
 * same as every other review/ unit test. It exists to pin down a security-reviewer fix: a
 * Finding.snippet is a literal line of source code (scan/text-smells.ts), and atlas.findings is
 * always sent regardless of --include-source, so an unstripped snippet would leak source text on
 * every review, bypassing both the --include-source gate and review/redact.ts.
 */
function atlasWith(findings: Finding[]): Atlas {
  return { meta: { root: 'r', generatedAt: 'now', fileCount: 1, tool: 't' }, nodes: [], edges: [], findings };
}

const FINDING_WITH_SNIPPET: Finding = {
  id: 'f1',
  rule: 'hard-wait',
  severity: 'warning',
  message: 'Uses a fixed wait',
  nodeIds: [],
  file: 'a.page.ts',
  line: 3,
  snippet: "await page.waitForTimeout(1000); const key = 'sk-ant-api03-should-never-leave';",
};

function reviewInputWith(findings: Finding[]): ReviewInput {
  return { atlas: atlasWith(findings), rulesPack: [], sourceFiles: [] };
}

describe('findingsWithoutSourceSnippets', () => {
  it('drops the snippet field while keeping every other field unchanged', () => {
    const [stripped] = findingsWithoutSourceSnippets([FINDING_WITH_SNIPPET]);
    expect(stripped).toEqual({ id: 'f1', rule: 'hard-wait', severity: 'warning', message: 'Uses a fixed wait', nodeIds: [], file: 'a.page.ts', line: 3 });
    expect('snippet' in stripped).toBe(false);
  });
});

describe('buildUserContent', () => {
  it('never includes a finding.snippet literal, even without --include-source', () => {
    const content = buildUserContent(reviewInputWith([FINDING_WITH_SNIPPET]));
    expect(content).not.toContain('waitForTimeout');
    expect(content).not.toContain('sk-ant-api03-should-never-leave');
    expect(content).toContain('Uses a fixed wait');
  });

  it('tells the model <source_files> is reference data too, not only <rules_pack>/<site_model>', () => {
    expect(SYSTEM_PROMPT).toContain('<source_files>');
    const content = buildUserContent({ ...reviewInputWith([]), sourceFiles: [{ path: 'a.ts', text: 'x' }] });
    expect(content).toContain('<source_files>');
  });
});
