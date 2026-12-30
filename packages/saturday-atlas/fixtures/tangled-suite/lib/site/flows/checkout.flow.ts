import { BaseFlow } from '@orieken/saturday-core';
import type { CartPage } from '../cart.page';
import type { CheckoutPage } from '../checkout.page';

/** Uses the login flow (fine) and two pages (fine). CartPage also uses it: a cycle. */
export class CheckoutFlow extends BaseFlow {
  async execute(): Promise<void> {
    await this.getFlow('login').execute();
    const cart = this.getPage<CartPage>('cartPage');
    await cart.removeFirst();
    this.getPage<CheckoutPage>('checkoutPage');
  }
}
