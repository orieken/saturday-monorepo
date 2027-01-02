import { BaseElement } from '@orieken/saturday-core';

/** The cart's line items and their quantity inputs. */
export class CartLinesElement extends BaseElement {
  async count(): Promise<number> {
    return this.locator.count();
  }

  async quantityOf(productName: string): Promise<string> {
    return this.locator.filter({ hasText: productName }).getByRole('spinbutton').inputValue();
  }

  async setFirstQuantity(quantity: number): Promise<void> {
    const input = this.locator.first().getByRole('spinbutton');
    await input.fill(String(quantity));
    await input.blur();
  }
}
