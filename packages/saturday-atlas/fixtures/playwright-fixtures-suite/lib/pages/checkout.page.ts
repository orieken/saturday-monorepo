import { Page } from '@playwright/test';

export class CheckoutPage {
  constructor(private readonly page: Page) {}

  async total(): Promise<string | null> {
    return this.page.getByTestId('order-total').textContent();
  }
}
