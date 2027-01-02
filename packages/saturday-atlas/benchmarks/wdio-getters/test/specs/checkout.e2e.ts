import { $, browser, expect } from '@wdio/globals';
import PurchaseFlow from '../flows/purchase.flow';
import SecurePage from '../pageobjects/secure.page';

describe('checkout', () => {
  it('a signed-in shopper can buy the first product', async () => {
    await PurchaseFlow.buyFirstProduct('ada', 'not-a-real-secret');
    await SecurePage.expectWelcome();
  });

  it('the pay button is disabled until terms are accepted', async () => {
    await PurchaseFlow.buyFirstProduct('ada', 'not-a-real-secret');
    // SMELL WD-7: the spec drives the browser itself instead of asking a page object.
    await $('[data-test=terms]').click();
    // SMELL WD-8: a fixed wait in a spec.
    await browser.pause(1000);
    await expect($('button=Pay')).toBeDisabled();
  });
});
