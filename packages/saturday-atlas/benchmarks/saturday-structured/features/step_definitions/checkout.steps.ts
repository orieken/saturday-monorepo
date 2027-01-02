import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ShopWorld } from '../support/world';
import { shippingAddress, shopperCredentials } from '../support/test-data';

Given('a signed-in shopper at checkout', async function (this: ShopWorld) {
  await this.site.signIn.execute(shopperCredentials());
  await this.site.reachCheckout.execute();
});

When('the shopper fills in shipping, accepts the terms and pays', async function (this: ShopWorld) {
  await this.site.checkoutPage.fillShipping(shippingAddress);
  await this.site.checkoutPage.acceptTerms();
  await this.site.checkoutPage.pay();
});

When('the shopper fills in shipping without accepting the terms', async function (this: ShopWorld) {
  await this.site.checkoutPage.fillShipping(shippingAddress);
});

Then('the confirmation shows an order number', async function (this: ShopWorld) {
  expect(await this.site.confirmationPage.orderNumber()).toMatch(/\S+/);
});

// One outcome, asserted directly: no branch that lets either behaviour pass.
Then('the Pay button is disabled', async function (this: ShopWorld) {
  expect(await this.site.checkoutPage.isPayEnabled()).toBe(false);
});
