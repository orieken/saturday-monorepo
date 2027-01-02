import { describe, expect, it } from 'vitest';
import { buildRulesPack, DEFAULT_RULES_PACK } from '../src/review/rules-pack';

describe('DEFAULT_RULES_PACK', () => {
  it('ships the Saturday Site-Centric rules and the Atlas layer and smell tables', () => {
    const ids = DEFAULT_RULES_PACK.map((doc) => doc.id);
    expect(ids).toContain('saturday-site-centric-rules');
    expect(ids).toContain('atlas-layers-and-smells');
    DEFAULT_RULES_PACK.forEach((doc) => expect(doc.source).toBe('default'));
  });
});

describe('buildRulesPack', () => {
  it('folds a user-supplied Markdown document into the rules pack, deriving its id from the heading', () => {
    const { rulesPack, warnings } = buildRulesPack([{ path: 'team-rules.md', text: '# Our Team Rules\n\nBody text.' }]);
    expect(rulesPack).toHaveLength(DEFAULT_RULES_PACK.length + 1);
    expect(rulesPack.at(-1)).toEqual({ id: 'our-team-rules', source: 'team-rules.md', body: '# Our Team Rules\n\nBody text.' });
    expect(warnings).toEqual([]);
  });

  it('falls back to the file name when a document has no heading', () => {
    const { rulesPack } = buildRulesPack([{ path: 'plain-notes.txt', text: 'Just some notes.' }]);
    expect(rulesPack.at(-1)?.id).toBe('plain-notes');
  });

  it('folds two --rules documents, each into the rules pack', () => {
    const { rulesPack } = buildRulesPack([
      { path: 'a.md', text: '# Rule A' },
      { path: 'b.md', text: '# Rule B' },
    ]);
    expect(rulesPack.map((doc) => doc.id)).toEqual([...DEFAULT_RULES_PACK.map((doc) => doc.id), 'rule-a', 'rule-b']);
  });

  it('skips a non-Markdown/text file with a warning, and keeps the rest', () => {
    const { rulesPack, warnings } = buildRulesPack([
      { path: 'rules.pdf', text: 'binary-ish content' },
      { path: 'good.md', text: '# Good Rule' },
    ]);
    expect(rulesPack.at(-1)?.id).toBe('good-rule');
    expect(warnings).toEqual(["Skipping 'rules.pdf': --rules accepts only Markdown or text files."]);
  });
});
