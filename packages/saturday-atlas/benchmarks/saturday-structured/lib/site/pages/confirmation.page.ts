import { BasePage, ButtonElement } from '@orieken/saturday-core';

export class ConfirmationPage extends BasePage {
  containerSelector = 'main[data-page="order-confirmation"]';
  path = '/orders/confirmation';

  protected initializeElements(): void {
    this.registerElement('orderNumber', ButtonElement, '[data-testid="order-number"]');
  }

  protected initializeFilters(): void {}

  async orderNumber(): Promise<string> {
    await this.waitForLoad();
    return this.getElement<ButtonElement>('orderNumber').getText();
  }
}
