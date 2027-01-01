import { test, expect } from '@playwright/test';
import { login, addFirstProductToCart, parsePrice } from './helpers/actions';

test.describe('Cart', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
  });

  test('adding a product shows it in the cart', async ({ page }) => {
    const productName = await addFirstProductToCart(page);
    await page.goto('/cart');

    const lineItem = page.getByTestId('cart-line-item').filter({ hasText: productName });
    await expect(lineItem).toHaveCount(1);
    await expect(lineItem.getByRole('spinbutton')).toHaveValue('1');
  });

  test('changing quantity updates the total', async ({ page }) => {
    await addFirstProductToCart(page);
    await page.goto('/cart');

    const total = page.getByTestId('cart-total');
    const initialTotal = parsePrice(await total.textContent());
    expect(initialTotal).toBeGreaterThan(0);

    const quantity = page.getByTestId('cart-line-item').first().getByRole('spinbutton');
    await quantity.fill('3');
    await quantity.blur();

    await expect
      .poll(async () => parsePrice(await total.textContent()))
      .toBeCloseTo(initialTotal * 3, 2);
  });

  test('setting quantity to 0 removes the item', async ({ page }) => {
    await addFirstProductToCart(page);
    await page.goto('/cart');

    const quantity = page.getByTestId('cart-line-item').first().getByRole('spinbutton');
    await quantity.fill('0');
    await quantity.blur();

    await expect(page.getByTestId('cart-line-item')).toHaveCount(0);
    await expect(page.getByText(/your cart is empty/i)).toBeVisible();
  });
});
