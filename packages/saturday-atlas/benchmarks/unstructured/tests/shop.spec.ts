import { test, expect } from '@playwright/test';

// The "big red flag" suite: the same ten scenarios as agent-generated/ and saturday-structured/,
// written with no structure and no standards. Every smell is on purpose and marked SMELL UN-n.

// SMELL UN-9 (proposed rule test-order-dependency): later tests rely on the cart this one fills.
test.describe.configure({ mode: 'serial' });

test('login works', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  // SMELL UN-8 (proposed rule hardcoded-credentials): a real-looking password in the test.
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'Passw0rd!2024');
  await page.click('button.btn.btn-primary');
  // SMELL UN-3: a fixed wait for the redirect.
  await page.waitForTimeout(3000);
  expect(page.url()).not.toContain('login');
});

test('bad password', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'nope');
  await page.click('button.btn.btn-primary');
  await page.waitForTimeout(2000);
  const text = await page.textContent('.alert');
  console.log('error text was', text);
  expect(text).toContain('Invalid');
});

test('empty login', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.click('button.btn.btn-primary');
  // SMELL UN-6 (proposed rule no-assertion): the test checks nothing.
  await page.waitForTimeout(1000);
});

test('search', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'Passw0rd!2024');
  await page.click('button.btn.btn-primary');
  await page.waitForTimeout(3000);
  await page.goto('http://localhost:3000/products');
  await page.fill('input[type=search]', 'shirt');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2000);
  // SMELL UN-5: a brittle, position-based XPath selector.
  const first = await page.textContent('//div[@id="app"]/div[2]/div/div[1]/h3');
  expect(first!.toLowerCase()).toContain('shirt');
});

test('search nothing', async ({ page }) => {
  await page.goto('http://localhost:3000/products');
  await page.fill('input[type=search]', 'zzzzzz');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2000);
  expect(await page.locator('.product-card').count()).toBe(0);
});

test('add to cart', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'Passw0rd!2024');
  await page.click('button.btn.btn-primary');
  await page.waitForTimeout(3000);
  await page.goto('http://localhost:3000/products');
  await page.click('.product-card:nth-child(1) button');
  await page.waitForTimeout(1000);
  await page.goto('http://localhost:3000/cart');
  expect(await page.locator('.cart-item').count()).toBe(1);
});

test('change qty', async ({ page }) => {
  // Relies on 'add to cart' having run first (UN-9).
  await page.goto('http://localhost:3000/cart');
  const before = await page.textContent('.cart-total');
  await page.fill('.cart-item input', '3');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(2000);
  const after = await page.textContent('.cart-total');
  expect(after).not.toBe(before);
});

test('qty zero', async ({ page }) => {
  await page.goto('http://localhost:3000/cart');
  await page.fill('.cart-item input', '0');
  await page.keyboard.press('Tab');
  await page.waitForTimeout(2000);
  expect(await page.locator('.cart-item').count()).toBe(0);
});
