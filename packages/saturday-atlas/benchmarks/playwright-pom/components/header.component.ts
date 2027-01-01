import { Locator, Page } from '@playwright/test';

/** Clean: locators built once in the constructor, no navigation, no assertions. */
export class HeaderComponent {
  readonly cartLink: Locator;
  readonly accountLink: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByRole('link', { name: 'Cart' });
    this.accountLink = page.getByRole('link', { name: 'Account' });
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
