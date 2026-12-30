// Records a walkthrough of the atlas map for the README.
// Usage: node scripts/record-demo.mjs <atlas.html> <out-dir>
// Writes <out-dir>/atlas-demo.webm. scripts/make-demo-media.sh turns it into MP4 and GIF.
import { chromium } from 'playwright';
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [atlasPath, outDir] = process.argv.slice(2);
if (!atlasPath || !outDir) {
  console.error('Usage: node scripts/record-demo.mjs <atlas.html> <out-dir>');
  process.exit(2);
}
const SIZE = { width: 1280, height: 720 };
const rawDir = resolve(outDir, 'raw');
mkdirSync(rawDir, { recursive: true });

/** A visible pointer, because a headless recording shows no cursor. */
const CURSOR = `
  const c = document.createElement('div');
  c.style.cssText = 'position:fixed;left:0;top:0;width:22px;height:22px;margin:-4px 0 0 -4px;z-index:99999;pointer-events:none;transition:transform .12s';
  c.innerHTML = '<svg width="22" height="22" viewBox="0 0 22 22"><path d="M3 2l14 9-6.5 1.2L7 19z" fill="#fff" stroke="#111" stroke-width="1.5"/></svg>';
  addEventListener('DOMContentLoaded', () => document.body.appendChild(c));
  addEventListener('mousemove', e => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }, true);
  addEventListener('mousedown', () => c.style.transform = 'scale(.8)', true);
  addEventListener('mouseup', () => c.style.transform = '', true);
`;

// CHROMIUM_PATH points at a preinstalled browser when Playwright's own download is missing.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({ viewport: SIZE, colorScheme: 'dark', recordVideo: { dir: rawDir, size: SIZE } });
await context.addInitScript(CURSOR);
const page = await context.newPage();
const pause = (ms) => page.waitForTimeout(ms);
let at = { x: 640, y: 360 };

async function moveTo(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  const target = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(target.x, target.y, { steps: 25 });
  at = target;
}
async function clickOn(locator, wait = 1400) {
  await moveTo(locator);
  await pause(250);
  await page.mouse.down();
  await page.mouse.up();
  await pause(wait);
}

await page.goto(pathToFileURL(resolve(atlasPath)).href);
await page.mouse.move(at.x, at.y);
await pause(2200);

// Zoom towards the pages, where the red edges are.
const stage = page.locator('#map');
const box = await stage.boundingBox();
await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.42, { steps: 25 });
for (let i = 0; i < 4; i++) { await page.mouse.wheel(0, -120); await pause(140); }
await pause(1600);
// The page that breaks the rules: it runs a flow, knows its site and opens another page.
await clickOn(page.locator('g.node[aria-label="page CartPage"]'), 2800);
// Follow one red dependency to the element that reaches back up into the page.
await clickOn(page.locator('#panel .deps button', { hasText: 'PriceTag' }), 2400);
// Back to the findings, then open the page that imports a step file.
await clickOn(page.locator('#panel button.finding', { hasText: 'All findings' }), 1000);
await clickOn(page.locator('#panel button.finding', { hasText: 'checkout.steps.ts, a higher layer' }), 2600);
await clickOn(page.locator('#panel button.finding', { hasText: 'All findings' }), 1000);
// Only the problems, then everything again.
await clickOn(page.locator('label', { hasText: 'Problems only' }), 2600);
await clickOn(page.locator('label', { hasText: 'Problems only' }), 1400);
// Find the flows by name.
await clickOn(page.locator('#search'), 300);
await page.keyboard.type('flow', { delay: 140 });
await pause(2000);
await page.locator('#search').fill('');
await page.locator('#search').dispatchEvent('input');
await clickOn(page.locator('#fit'), 1600);

await context.close();
await browser.close();
const [video] = readdirSync(rawDir).filter((name) => name.endsWith('.webm'));
renameSync(join(rawDir, video), resolve(outDir, 'atlas-demo.webm'));
rmSync(rawDir, { recursive: true, force: true });
console.log('wrote', resolve(outDir, 'atlas-demo.webm'));
