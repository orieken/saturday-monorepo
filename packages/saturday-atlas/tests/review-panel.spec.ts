import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { Atlas } from '../src/domain/model';
import { Review } from '../src/domain/review';
import { renderAtlasPage, scanDirectory } from '../src/index';

const FIXTURE = fileURLToPath(new URL('../fixtures/tangled-suite', import.meta.url));
const atlas = scanDirectory(FIXTURE);
const knownNodeId = atlas.nodes[0].id;

const REVIEW: Review = {
  summary: 'The site model mostly flows down the layers.',
  verdicts: [{ ruleId: 'wrong-direction', status: 'fail', evidence: [knownNodeId] }],
  rankedChanges: ['Move the page-to-flow hand-off into a flow.\nconst leaked = "should not render as a second line";'],
  droppedClaimCount: 2,
  model: 'claude-opus-5-6',
  generatedAt: '2026-12-31T00:00:00.000Z',
  inputTokens: 4321,
};

/** Writes a fresh, self-contained HTML page per call — no shared state across parallel workers. */
function writePage(reviewed: Atlas, review?: Review): string {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-review-panel-'));
  const htmlPath = join(dir, 'atlas.html');
  writeFileSync(htmlPath, renderAtlasPage(reviewed, review));
  return pathToFileURL(htmlPath).href;
}

test.use({ colorScheme: 'light' });

test.describe('Review panel, opened from disk', () => {
  test('shows the summary, a verdict with its evidence, and the dropped-claim count', async ({ page }) => {
    await page.goto(writePage(atlas, REVIEW));
    const section = page.locator('#review');
    await expect(section).toBeVisible();
    await expect(page.locator('#reviewSummary')).toHaveText(REVIEW.summary);
    await expect(page.locator('#reviewVerdicts li.verdict.fail')).toHaveCount(1);
    await expect(page.locator('#reviewVerdicts')).toContainText('2 claim(s) dropped');
  });

  test('shows at most one line per ranked change, even when the model embeds a second line', async ({ page }) => {
    await page.goto(writePage(atlas, REVIEW));
    const changeText = await page.locator('#reviewChanges li').first().textContent();
    expect(changeText).toBe('Move the page-to-flow hand-off into a flow.');
    expect(changeText).not.toContain('should not render as a second line');
  });

  test('shows the model, date and input token count in the footer', async ({ page }) => {
    await page.goto(writePage(atlas, REVIEW));
    const footer = await page.locator('#reviewFooter').textContent();
    expect(footer).toContain('claude-opus-5-6');
    expect(footer).toContain('2026-12-31');
    expect(footer).toContain('4321');
  });

  test('hides the section entirely when no review ran', async ({ page }) => {
    await page.goto(writePage(atlas));
    await expect(page.locator('#review')).toBeHidden();
  });
});
