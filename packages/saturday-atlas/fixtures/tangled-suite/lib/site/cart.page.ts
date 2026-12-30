import { BasePage, BaseSite, ButtonElement } from '@orieken/saturday-core';
import { Page, expect } from '@playwright/test';
import { CheckoutFlow } from './flows/checkout.flow';
import { CheckoutPage } from './checkout.page';
import { Shop } from './shop.site';

/** Tangled on purpose: it runs a flow, knows its site, opens another page and asserts. */
export class CartPage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/cart'; }

  constructor(page: Page, site: BaseSite) {
    super(page, site);
  }

  protected initializeElements(): void {
    this.registerElement('checkoutBtn', ButtonElement, '[data-testid="checkout-btn"]');
  }
  protected initializeFilters(): void {}

  async checkoutNow(): Promise<CheckoutPage> {
    await new CheckoutFlow(this.site).execute();
    return (this.site as Shop).checkoutPage;
  }

  async expectTotal(total: string): Promise<void> {
    await expect(this.page.locator('[data-testid="cart-total"]')).toHaveText(total);
  }

  async removeFirst(): Promise<void> {
    await this.page.locator('[data-testid="remove-item-btn"]').first().click();
    await this.page.waitForTimeout(500);
  }
}
