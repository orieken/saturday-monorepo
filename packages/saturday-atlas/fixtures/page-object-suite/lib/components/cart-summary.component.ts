import { CartPage } from '../pages/cart.page';

/** Deliberately wrong-direction: a partial must not depend on a page. */
export class CartSummaryComponent {
  constructor(private readonly cartPage: CartPage) {}

  async refresh(): Promise<string | null> {
    return this.cartPage.total();
  }
}
