import { Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { ShopWorld } from '../support/world';
import { shopperCredentials } from '../support/test-data';

When('the shopper signs in with valid credentials', async function (this: ShopWorld) {
  await this.site.signIn.execute(shopperCredentials());
});

When('the shopper signs in with the password {string}', async function (this: ShopWorld, password: string) {
  await this.site.signIn.execute({ username: shopperCredentials().username, password });
});

When('the shopper submits the sign-in form empty', async function (this: ShopWorld) {
  await this.site.loginPage.visit();
  await this.site.loginPage.signIn('', '');
});

Then('the shopper is signed in', async function (this: ShopWorld) {
  expect(await this.site.loginPage.isLoaded()).toBe(false);
});

Then('the sign-in error mentions {string}', async function (this: ShopWorld, text: string) {
  expect((await this.site.loginPage.errorText()).toLowerCase()).toContain(text);
});

Then('the username field is marked invalid', async function (this: ShopWorld) {
  expect(await this.site.loginPage.isUsernameMarkedInvalid()).toBe(true);
});
