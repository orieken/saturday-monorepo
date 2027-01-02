import { $ } from '@wdio/globals';
import LoginPage from '../pageobjects/login.page';
import InventoryPage from '../pageobjects/inventory.page';
import ItemPage from '../pageobjects/item.page';

/** Flow layer: composes page objects. Its page dependencies point the right way. */
class PurchaseFlow {
  public async buyFirstProduct(user: string, secret: string) {
    await LoginPage.open();
    await LoginPage.signIn(user, secret);
    await InventoryPage.addFirstItem();
  }

  public async checkoutCurrentItem() {
    await ItemPage.btnAddToCart.click();
    await $('[data-test=checkout]').click();
  }
}

export default new PurchaseFlow();
