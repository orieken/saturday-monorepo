import { test, expect } from '@playwright/test';
import { Shop } from '../lib/site/shop.site';

test('adding an item shows it in the cart', async ({ page }) => {
  const site = new Shop(page);
  await site.homePage.addFirstProductToCart();
  await page.getByTestId('cart-link').click();
  await expect(site.cartPage.getElement('checkoutBtn').getLocator()).toBeVisible();
});
