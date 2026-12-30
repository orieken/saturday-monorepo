import { BasePage, BaseSite, ButtonElement } from '@orieken/saturday-core';
import { Page } from '@playwright/test';

/** Clean: registers its elements and depends on nothing above it. */
export class HomePage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/'; }

  constructor(page: Page, site: BaseSite) {
    super(page, site);
  }

  protected initializeElements(): void {
    this.registerElement('addToCart', ButtonElement, '[data-testid="add-to-cart-btn"]');
    this.registerElement('cartLink', ButtonElement, '[data-testid="cart-link"]');
  }
  protected initializeFilters(): void {}

  async addFirstProductToCart(): Promise<void> {
    await this.getElement<ButtonElement>('addToCart').click();
  }
}
