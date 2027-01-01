import { Page } from '@playwright/test';
import { CartPage } from '../pages/cart.page';
import { LoginPage } from '../pages/login.page';
import { ProductPage } from '../pages/product.page';

/** Flow layer: composes pages. Its page dependencies point the right way. */
export class CheckoutActions {
  constructor(private readonly page: Page) {}

  async buyFirstProduct(user: string, secret: string): Promise<void> {
    const login = new LoginPage(this.page);
    await login.goto();
    await login.signIn(user, secret);
    await new ProductPage(this.page).addToCart();
    await new CartPage(this.page).checkoutButton.click();
  }

  async payAsGuest(): Promise<void> {
    const cart = new CartPage(this.page);
    await cart.checkoutButton.click();
  }
}
