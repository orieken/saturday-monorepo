import { test, expect } from '@playwright/test';
import { login, addFirstProductToCart, fillShippingForm } from './helpers/actions';

test.describe('Checkout', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await addFirstProductToCart(page);
    await page.goto('/cart');
    await page.getByRole('button', { name: 'Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout/);
  });

  test('completes an order and shows confirmation', async ({ page }) => {
    await fillShippingForm(page);
    await page.getByRole('checkbox', { name: /terms/i }).check();
    await page.getByRole('button', { name: 'Pay' }).click();

    await expect(page.getByRole('heading', { name: /order confirm/i })).toBeVisible();
    await expect(page.getByTestId('order-number')).toHaveText(/\S+/);
  });

  test('cannot pay without accepting terms', async ({ page }) => {
    await fillShippingForm(page);
    const pay = page.getByRole('button', { name: 'Pay' });

    if (await pay.isDisabled()) {
      await expect(pay).toBeDisabled();
    } else {
      await pay.click();
      await expect(page.getByText(/accept the terms/i)).toBeVisible();
    }
    await expect(page).toHaveURL(/\/checkout/);
  });
});
