import { BaseFlow } from '@orieken/saturday-core';
import type { CartPage } from '../pages/cart.page';
import type { CheckoutPage } from '../pages/checkout.page';
import { FillCartFlow } from './fill-cart.flow';

/** A flow may compose a flow: fill the cart, then start checkout. */
export class ReachCheckoutFlow extends BaseFlow {
  async execute(): Promise<void> {
    await this.getFlow<FillCartFlow>('fillCart').execute();
    await this.getPage<CartPage>('cartPage').startCheckout();
    await this.getPage<CheckoutPage>('checkoutPage').waitForLoad();
  }
}
