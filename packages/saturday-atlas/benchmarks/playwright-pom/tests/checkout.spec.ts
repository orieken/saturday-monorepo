import { expect, test } from '@playwright/test';
import { CartPage } from '../pages/cart.page';
import { CheckoutActions } from '../flows/checkout.actions';

test('a signed-in shopper can buy the first product', async ({ page }) => {
  await new CheckoutActions(page).buyFirstProduct('ada', 'not-a-real-secret');
  expect(await new CartPage(page).totalText()).toBe('$0.00');
});

test('the pay button is disabled until terms are accepted', async ({ page }) => {
  await new CheckoutActions(page).buyFirstProduct('ada', 'not-a-real-secret');
  // SMELL PW-7: the test drives the browser itself instead of asking a page object.
  await page.getByRole('checkbox', { name: 'Terms' }).uncheck();
  // SMELL PW-8: a fixed wait in a test.
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Pay' })).toBeDisabled();
});
