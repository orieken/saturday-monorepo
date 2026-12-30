import { BaseElement } from '@orieken/saturday-core';
import { CartPage } from '../cart.page';

/** An element that reaches up into a page. */
export class PriceTag extends BaseElement {
  async amount(): Promise<number> {
    return parseFloat((await this.getText()).replace(' gp', ''));
  }

  async matchesCart(cart: CartPage): Promise<boolean> {
    return (await cart.isVisible?.()) ?? false;
  }
}
