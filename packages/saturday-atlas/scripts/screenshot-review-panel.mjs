// Takes a screenshot of the AI review panel in an Atlas report, and prints the panel's text.
//
//   node scripts/screenshot-review-panel.mjs <review.html> <panel.png>
//
// Needs Playwright's Chromium (`pnpm exec playwright install chromium`). Set CHROMIUM_PATH to use a
// browser that is already installed. The screenshot is at 2x so it stays sharp on a slide.
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const [, , reportPath, pngPath] = process.argv;
if (!reportPath || !pngPath) {
  console.error('usage: node scripts/screenshot-review-panel.mjs <review.html> <panel.png>');
  process.exit(2);
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(resolve(reportPath)).href);
const panel = page.locator('#review');
await panel.waitFor({ state: 'visible', timeout: 15_000 });
await panel.scrollIntoViewIfNeeded();
await panel.screenshot({ path: pngPath });
console.log(await panel.innerText());
await browser.close();
