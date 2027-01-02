import { BaseFlow } from '@orieken/saturday-core';
import type { CartPage } from '../pages/cart.page';
import type { ProductsPage } from '../pages/products.page';

/** Adds the first product and opens the cart. Returns the product's name for the test to check. */
export class FillCartFlow extends BaseFlow {
  addedProduct = '';

  async execute(): Promise<void> {
    const products = this.getPage<ProductsPage>('productsPage');
    await products.visit();
    this.addedProduct = await products.addFirstProductToCart();
    await this.getPage<CartPage>('cartPage').visit();
  }
}
