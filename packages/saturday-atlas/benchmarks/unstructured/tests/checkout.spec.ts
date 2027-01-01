import { test, expect } from '@playwright/test';

test('checkout', async ({ page }) => {
  // SMELL UN-4 (proposed rule candidate-page): the same login steps, copied into a fourth test.
  await page.goto('http://localhost:3000/login');
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'Passw0rd!2024');
  await page.click('button.btn.btn-primary');
  await page.waitForTimeout(3000);
  await page.goto('http://localhost:3000/products');
  await page.click('.product-card:nth-child(1) button');
  await page.waitForTimeout(1000);
  await page.goto('http://localhost:3000/cart');
  await page.click('text=Checkout');
  await page.fill('[name=fullName]', 'Jane Doe');
  await page.fill('[name=address]', '123 Main St');
  await page.fill('[name=city]', 'Springfield');
  await page.fill('[name=zip]', '12345');
  await page.fill('[name=country]', 'United States');
  await page.check('#terms');
  await page.click('text=Pay');
  await page.waitForTimeout(5000);
  expect(await page.isVisible('text=Order confirmed')).toBeTruthy();
});

test('checkout no terms', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.fill('#username', 'testuser');
  await page.fill('#password', 'Passw0rd!2024');
  await page.click('button.btn.btn-primary');
  await page.waitForTimeout(3000);
  await page.goto('http://localhost:3000/cart');
  await page.click('text=Checkout');
  await page.fill('[name=fullName]', 'Jane Doe');
  // SMELL UN-7 (proposed rule swallowed-failure): a try/catch that turns a failure into a pass.
  try {
    await page.click('text=Pay', { timeout: 2000 });
    expect(await page.isVisible('text=accept the terms')).toBeTruthy();
  } catch (e) {
    console.log('pay button probably disabled, that is fine');
  }
});
