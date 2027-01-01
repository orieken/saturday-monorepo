import { Locator, Page } from '@playwright/test';
import { CheckoutActions } from '../flows/checkout.actions';

export class CartPage {
  readonly total: Locator;
  readonly checkoutButton: Locator;

  constructor(private readonly page: Page) {
    this.total = page.getByTestId('cart-total');
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
  }

  async totalText(): Promise<string | null> {
    return this.total.textContent();
  }

  /** SMELL PW-1: the page runs a flow. The flow already uses this page, so the two form a loop. */
  async checkoutAsGuest(): Promise<void> {
    await new CheckoutActions(this.page).payAsGuest();
  }
}
