import { Page } from '@playwright/test';

export class HomePage {
  constructor(private readonly page: Page) {}

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async openCart(): Promise<void> {
    await this.page.getByTestId('cart-link').click();
  }
}
