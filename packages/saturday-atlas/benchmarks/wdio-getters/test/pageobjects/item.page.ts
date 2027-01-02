import { $ } from '@wdio/globals';
import Page from './page';
import PurchaseFlow from '../flows/purchase.flow';

class ItemPage extends Page {
  public get btnAddToCart() {
    return $('.add-to-cart');
  }

  /** SMELL WD-1: the page runs a flow. The flow already uses this page, so the two form a loop. */
  public async buyNow() {
    await PurchaseFlow.checkoutCurrentItem();
  }
}

export default new ItemPage();
