import { Page } from '@playwright/test';

export class CartPage {
  constructor(private readonly page: Page) {}

  async total(): Promise<string | null> {
    return this.page.getByTestId('cart-total').textContent();
  }
}
