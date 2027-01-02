import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ShopWorld } from '../support/world';
import { shopperCredentials } from '../support/test-data';

Given('a signed-in shopper', async function (this: ShopWorld) {
  await this.site.signIn.execute(shopperCredentials());
  await this.site.productsPage.visit();
});

When('the shopper searches for {string}', async function (this: ShopWorld, term: string) {
  await this.site.productsPage.search(term);
});

Then('every product shown mentions {string}', async function (this: ShopWorld, term: string) {
  const names = await this.site.productsPage.productNames();
  expect(names.length).toBeGreaterThan(0);
  names.forEach((name) => expect(name.toLowerCase()).toContain(term));
});

Then('no products are shown', async function (this: ShopWorld) {
  expect(await this.site.productsPage.productNames()).toEqual([]);
});
