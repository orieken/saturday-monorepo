import { $, browser } from '@wdio/globals';
import Page from './page';
import ItemPage from './item.page';

class InventoryPage extends Page {
  public get firstItem() {
    return $('.inventory-item');
  }

  public async addFirstItem() {
    // SMELL WD-2: a selector written inline in a method instead of a getter.
    await $('.inventory-item .add-to-cart').click();
    // SMELL WD-3: a fixed wait for the cart badge animation.
    await browser.pause(500);
  }

  /** SMELL WD-5: fluent navigation, a page that hands back the next page. */
  public async openFirstItem() {
    await this.firstItem.click();
    return ItemPage;
  }
}

export default new InventoryPage();
