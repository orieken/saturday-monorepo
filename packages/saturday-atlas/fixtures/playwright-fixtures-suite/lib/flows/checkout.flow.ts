import { Page } from '@playwright/test';
import { InventoryPage } from '../pages/inventory.page';
import { CheckoutPage } from '../pages/checkout.page';

export class CheckoutFlow {
  private readonly inventory: InventoryPage;
  private readonly checkout: CheckoutPage;

  constructor(page: Page) {
    this.inventory = new InventoryPage(page);
    this.checkout = new CheckoutPage(page);
  }

  async buyFirstItem(): Promise<CheckoutPage> {
    await this.inventory.addFirstToCart();
    return this.checkout;
  }
}
