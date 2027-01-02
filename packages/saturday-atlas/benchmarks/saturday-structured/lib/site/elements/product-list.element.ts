import { BaseElement } from '@orieken/saturday-core';

/** The product grid. Repeated cards live behind one element, so pages never build locators. */
export class ProductListElement extends BaseElement {
  async count(): Promise<number> {
    return this.locator.count();
  }

  async names(): Promise<string[]> {
    return this.locator.getByRole('heading').allTextContents();
  }

  async addToCart(productName: string): Promise<void> {
    await this.locator.filter({ hasText: productName }).getByRole('button', { name: 'Add to cart' }).click();
  }

  async addFirstToCart(): Promise<string> {
    const card = this.locator.first();
    const name = (await card.getByRole('heading').textContent())?.trim() ?? '';
    await card.getByRole('button', { name: 'Add to cart' }).click();
    return name;
  }
}
