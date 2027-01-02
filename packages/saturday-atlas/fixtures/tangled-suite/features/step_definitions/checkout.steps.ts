import { When, Then } from '@cucumber/cucumber';
import assert from 'assert';

export const CHECKOUT_COPY = 'Checkout';

When('I check out', async function () {
  await this.site.cart.checkoutNow();
  await this.site.checkout.execute();
});

Then('I see the order total', async function () {
  const total = await this.site.cartPage.page.locator('[data-testid="order-total"]').textContent();
  assert.ok(total);
});
