import { Locator, Page } from '@playwright/test';
import { CartPage } from './cart.page';

export class ProductPage {
  readonly title: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByRole('heading', { level: 1 });
  }

  async addToCart(): Promise<void> {
    // SMELL PW-2: a locator built inline in a method instead of once in the constructor.
    await this.page.locator('.add-to-cart').click();
    // SMELL PW-3: a fixed wait for the cart badge animation.
    await this.page.waitForTimeout(500);
  }

  /** SMELL PW-5: fluent navigation, a page that builds the next page. */
  async goToCart(): Promise<CartPage> {
    await this.page.getByRole('link', { name: 'Cart' }).click();
    return new CartPage(this.page);
  }
}
