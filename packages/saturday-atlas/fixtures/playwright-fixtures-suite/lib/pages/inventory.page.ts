import { Page } from '@playwright/test';

export class InventoryPage {
  constructor(private readonly page: Page) {}

  async addFirstToCart(): Promise<void> {
    await this.page.getByTestId('add-to-cart').first().click();
  }
}
