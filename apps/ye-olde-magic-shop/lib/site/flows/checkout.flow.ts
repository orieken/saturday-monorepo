import { BaseFlow } from '@orieken/saturday-core';
import type { HomePage } from '../home.page';
import type { CartPage } from '../cart.page';

export interface CheckoutFlowParams {
  addProduct?: 'first' | 'random';
}

/**
 * Add a product to the cart, go to the cart, and complete the transaction.
 */
export class CheckoutFlow extends BaseFlow {
  async execute(params?: Record<string, unknown>): Promise<void> {
    const { addProduct } = params as unknown as CheckoutFlowParams;
    const home = this.getPage<HomePage>('homePage');
    if (addProduct === 'random') {
      await home.addRandomProductToCart();
    } else {
      await home.addFirstProductToCart();
    }
    await home.goToCart();
    const cart = this.getPage<CartPage>('cartPage');
    await cart.completeTransaction();
  }
}
