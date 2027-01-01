import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ShopWorld } from '../support/world';
import { shopperCredentials } from '../support/test-data';

Given('a signed-in shopper with one product in the cart', async function (this: ShopWorld) {
  await this.site.signIn.execute(shopperCredentials());
  await this.site.fillCart.execute();
  this.singleItemTotal = await this.site.cartPage.total();
});

When('the shopper sets the quantity to {int}', async function (this: ShopWorld, quantity: number) {
  await this.site.cartPage.setFirstQuantity(quantity);
});

Then('the cart holds the added product with quantity {string}', async function (this: ShopWorld, quantity: string) {
  expect(await this.site.cartPage.lineCount()).toBe(1);
  expect(await this.site.cartPage.quantityOf(this.site.fillCart.addedProduct)).toBe(quantity);
});

Then('the total is {int} times the single-item total', async function (this: ShopWorld, times: number) {
  await expect.poll(() => this.site.cartPage.total()).toBeCloseTo(this.singleItemTotal * times, 2);
});

Then('the cart is empty', async function (this: ShopWorld) {
  await expect.poll(() => this.site.cartPage.lineCount()).toBe(0);
});
