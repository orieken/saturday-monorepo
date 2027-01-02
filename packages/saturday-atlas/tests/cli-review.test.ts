import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runReviewCommand } from '../src/cli';
import { ReviewInput, ReviewOutcome, ReviewProvider } from '../src/domain/review';

// A fake FAKE_KEY stands in for a real credential — review-boundary and this file together prove
// that it never appears anywhere this command prints or writes, across every exit path.
const FAKE_KEY = 'sk-ant-api03-not-a-real-key-0000000000000000';

function fakeProvider(overrides: Partial<ReviewProvider> = {}): ReviewProvider {
  return {
    hasCredential: async () => true,
    review: async (): Promise<ReviewOutcome> => ({
      kind: 'completed',
      responseText: JSON.stringify({ summary: 'Looks fine.', verdicts: [], rankedChanges: [] }),
      model: 'claude-opus-5-6',
      inputTokens: 10,
    }),
    ...overrides,
  };
}

describe('cli review subcommand', () => {
  let dir: string;
  let out: string;
  let log: string[];
  let err: string[];

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'atlas-review-cli-'));
    out = join(dir, 'atlas.html');
    log = [];
    err = [];
    vi.spyOn(console, 'log').mockImplementation((message: string) => {
      log.push(message);
    });
    vi.spyOn(console, 'error').mockImplementation((message: string) => {
      err.push(message);
    });
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('exits 2 and writes no file when the directory does not exist', async () => {
    const code = await runReviewCommand(join(dir, 'missing'), { out }, fakeProvider());
    expect(code).toBe(2);
    expect(existsSync(out)).toBe(false);
  });

  it('exits 3 and writes no file when no credential is configured and --dry-run is not given', async () => {
    const provider = fakeProvider({ hasCredential: async () => false });
    const code = await runReviewCommand(dir, { out }, provider);
    expect(code).toBe(3);
    expect(existsSync(out)).toBe(false);
  });

  it('exits 0, prints the review input and token count, and sends nothing when --dry-run is given with no credential', async () => {
    const reviewSpy = vi.fn();
    const provider = fakeProvider({ hasCredential: async () => false, review: reviewSpy });
    const code = await runReviewCommand(dir, { out, 'dry-run': true }, provider);
    expect(code).toBe(0);
    expect(reviewSpy).not.toHaveBeenCalled();
    expect(existsSync(out)).toBe(false);
    expect(log.some((line) => line.includes('tokens'))).toBe(true);
  });

  it('writes the report with a review panel and exits 0 on a completed, validated review', async () => {
    const code = await runReviewCommand(dir, { out }, fakeProvider());
    expect(code).toBe(0);
    const html = readFileSync(out, 'utf8');
    expect(html).toContain('"summary":"Looks fine."');
  });

  it('writes the report without a review panel and exits 4 on a refusal', async () => {
    const provider = fakeProvider({ review: async () => ({ kind: 'refused', reason: 'refusal' }) });
    const code = await runReviewCommand(dir, { out }, provider);
    expect(code).toBe(4);
    expect(readFileSync(out, 'utf8')).toContain('"review":null');
  });

  it('writes the report without a review panel and exits 4 on a timeout or provider error', async () => {
    const provider = fakeProvider({ review: async () => ({ kind: 'unavailable', reason: 'The review request timed out.' }) });
    const code = await runReviewCommand(dir, { out }, provider);
    expect(code).toBe(4);
    expect(readFileSync(out, 'utf8')).toContain('"review":null');
  });

  it('exits 5 and sends nothing when still over the token ceiling after dropping green edges', async () => {
    const reviewSpy = vi.fn();
    const provider = fakeProvider({ review: reviewSpy });
    const code = await runReviewCommand(dir, { out, 'max-input-tokens': '1' }, provider);
    expect(code).toBe(5);
    expect(reviewSpy).not.toHaveBeenCalled();
    expect(existsSync(out)).toBe(false);
  });

  it('exits 2 for a non-integer --max-input-tokens value', async () => {
    const code = await runReviewCommand(dir, { out, 'max-input-tokens': 'nonsense' }, fakeProvider());
    expect(code).toBe(2);
  });

  it('folds a --rules document into the rules pack sent for review', async () => {
    const rulesPath = join(dir, 'team-rules.md');
    writeFileSync(rulesPath, '# Team Rules\nNever skip code review.');
    let seenInput: ReviewInput | undefined;
    const provider = fakeProvider({
      review: async (input) => {
        seenInput = input;
        return { kind: 'completed', responseText: JSON.stringify({ summary: 's', verdicts: [], rankedChanges: [] }), model: 'claude-opus-5-6', inputTokens: 1 };
      },
    });
    const code = await runReviewCommand(dir, { out, rules: [rulesPath] }, provider);
    expect(code).toBe(0);
    expect(seenInput?.rulesPack.map((doc) => doc.id)).toContain('team-rules');
  });

  it('sends no source files without --include-source', async () => {
    writeFileSync(join(dir, 'a.page.ts'), 'export class APage {}\n');
    let seenInput: ReviewInput | undefined;
    const provider = fakeProvider({
      review: async (input) => {
        seenInput = input;
        return { kind: 'completed', responseText: JSON.stringify({ summary: 's', verdicts: [], rankedChanges: [] }), model: 'claude-opus-5-6', inputTokens: 1 };
      },
    });
    await runReviewCommand(dir, { out }, provider);
    expect(seenInput?.sourceFiles).toEqual([]);
  });

  it('redacts a token-shaped string from included source and reports the count', async () => {
    // test-bypasses-model fires only once a model class is mapped, and is an error finding
    // naming bypass.spec.ts — build-input.ts's error-findings-first selection picks it up for
    // --include-source without any further setup.
    writeFileSync(
      join(dir, 'x.page.ts'),
      "import { BasePage } from '@orieken/saturday-core';\nexport class XPage extends BasePage {}\n",
    );
    writeFileSync(
      join(dir, 'bypass.spec.ts'),
      `test('t', async ({ page }) => { await page.locator('x').click(); });\nconst key = '${FAKE_KEY}';\n`,
    );
    let seenInput: ReviewInput | undefined;
    const provider = fakeProvider({
      review: async (input) => {
        seenInput = input;
        return { kind: 'completed', responseText: JSON.stringify({ summary: 's', verdicts: [], rankedChanges: [] }), model: 'claude-opus-5-6', inputTokens: 1 };
      },
    });
    const code = await runReviewCommand(dir, { out, 'include-source': true }, provider);
    expect(code).toBe(0);
    expect(seenInput?.sourceFiles.some((file) => file.path === 'bypass.spec.ts')).toBe(true);
    const sent = seenInput?.sourceFiles.map((file) => file.text).join('\n') ?? '';
    expect(sent).not.toContain(FAKE_KEY);
    expect(log.some((line) => line.includes('Redacted 1'))).toBe(true);
  });

  it('never prints or writes the fake API key across the dry-run, success, refusal, timeout and over-ceiling paths', async () => {
    writeFileSync(join(dir, 'broken.page.ts'), `const key = '${FAKE_KEY}';\n`);
    const providers: Record<string, ReviewProvider> = {
      dryRun: fakeProvider({ hasCredential: async () => false }),
      success: fakeProvider(),
      refused: fakeProvider({ review: async () => ({ kind: 'refused', reason: 'refusal' }) }),
      timeout: fakeProvider({ review: async () => ({ kind: 'unavailable', reason: 'The review request timed out.' }) }),
    };
    for (const [name, provider] of Object.entries(providers)) {
      const path = join(dir, `${name}.html`);
      await runReviewCommand(dir, { out: path, 'dry-run': name === 'dryRun' }, provider);
      if (existsSync(path)) expect(readFileSync(path, 'utf8')).not.toContain(FAKE_KEY);
    }
    // An impossible ceiling forces exit 5 before anything is sent — the "largest remaining part"
    // error message must name a part, never quote any source text from the scanned directory.
    const overCeilingSpy = vi.fn();
    await runReviewCommand(
      dir,
      { out: join(dir, 'overCeiling.html'), 'include-source': true, 'max-input-tokens': '1' },
      fakeProvider({ review: overCeilingSpy }),
    );
    expect(overCeilingSpy).not.toHaveBeenCalled();
    expect(log.join('\n')).not.toContain(FAKE_KEY);
    expect(err.join('\n')).not.toContain(FAKE_KEY);
  });
});
