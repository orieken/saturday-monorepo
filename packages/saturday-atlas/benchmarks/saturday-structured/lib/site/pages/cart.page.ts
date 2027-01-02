import { BasePage, ButtonElement } from '@orieken/saturday-core';
import { CartLinesElement } from '../elements/cart-lines.element';

export class CartPage extends BasePage {
  containerSelector = 'main[data-page="cart"]';
  path = '/cart';

  protected initializeElements(): void {
    this.registerElement('lines', CartLinesElement, '[data-testid="cart-line-item"]');
    this.registerElement('total', ButtonElement, '[data-testid="cart-total"]');
    this.registerElement('checkout', ButtonElement, 'button[data-testid="checkout"]');
  }

  protected initializeFilters(): void {}

  async lineCount(): Promise<number> {
    return this.getElement<CartLinesElement>('lines').count();
  }

  async quantityOf(productName: string): Promise<string> {
    return this.getElement<CartLinesElement>('lines').quantityOf(productName);
  }

  async setFirstQuantity(quantity: number): Promise<void> {
    await this.getElement<CartLinesElement>('lines').setFirstQuantity(quantity);
  }

  async total(): Promise<number> {
    return Number((await this.getElement<ButtonElement>('total').getText()).replace(/[^0-9.]/g, ''));
  }

  async startCheckout(): Promise<void> {
    await this.getElement<ButtonElement>('checkout').click();
  }
}
