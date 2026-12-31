import { Page } from '@playwright/test';
import { HomePage } from '../pages/home.page';
import { CartPage } from '../pages/cart.page';

/** A classic page-object "Actions" class: composes two pages into one user-facing flow. */
export class CartActions {
  private readonly home: HomePage;
  private readonly cart: CartPage;

  constructor(page: Page) {
    this.home = new HomePage(page);
    this.cart = new CartPage(page);
  }

  async addFirstItemAndOpenCart(): Promise<CartPage> {
    await this.home.goto();
    await this.home.openCart();
    return this.cart;
  }
}
