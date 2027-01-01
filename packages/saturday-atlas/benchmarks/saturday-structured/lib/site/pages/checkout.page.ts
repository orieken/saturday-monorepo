import { BasePage, ButtonElement, InputElement } from '@orieken/saturday-core';

export interface ShippingAddress {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export class CheckoutPage extends BasePage {
  containerSelector = 'main[data-page="checkout"]';
  path = '/checkout';

  protected initializeElements(): void {
    this.registerElement('fullName', InputElement, 'input[name="fullName"]');
    this.registerElement('address', InputElement, 'input[name="address"]');
    this.registerElement('city', InputElement, 'input[name="city"]');
    this.registerElement('postalCode', InputElement, 'input[name="postalCode"]');
    this.registerElement('country', InputElement, 'input[name="country"]');
    this.registerElement('terms', InputElement, 'input[name="terms"]');
    this.registerElement('pay', ButtonElement, 'button[data-testid="pay"]');
  }

  protected initializeFilters(): void {}

  async fillShipping(address: ShippingAddress): Promise<void> {
    await this.getElement<InputElement>('fullName').fill(address.fullName);
    await this.getElement<InputElement>('address').fill(address.address);
    await this.getElement<InputElement>('city').fill(address.city);
    await this.getElement<InputElement>('postalCode').fill(address.postalCode);
    await this.getElement<InputElement>('country').fill(address.country);
  }

  async acceptTerms(): Promise<void> {
    await this.getElement<InputElement>('terms').click();
  }

  async isPayEnabled(): Promise<boolean> {
    return this.getElement<ButtonElement>('pay').isEnabled();
  }

  async pay(): Promise<void> {
    await this.getElement<ButtonElement>('pay').click();
  }
}
