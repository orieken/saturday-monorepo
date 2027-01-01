import { Locator, Page } from '@playwright/test';

/** SMELL PW-6: one page object for every account screen, 24 public members. */
export class AccountPage {
  readonly nameField: Locator;
  readonly emailField: Locator;
  readonly phoneField: Locator;
  readonly streetField: Locator;
  readonly cityField: Locator;
  readonly postcodeField: Locator;
  readonly countryField: Locator;
  readonly newsletterField: Locator;
  readonly ordersField: Locator;
  readonly wishlistField: Locator;
  readonly addressesField: Locator;
  readonly paymentsField: Locator;

  constructor(private readonly page: Page) {
    this.nameField = page.getByTestId('account-name');
    this.emailField = page.getByTestId('account-email');
    this.phoneField = page.getByTestId('account-phone');
    this.streetField = page.getByTestId('account-street');
    this.cityField = page.getByTestId('account-city');
    this.postcodeField = page.getByTestId('account-postcode');
    this.countryField = page.getByTestId('account-country');
    this.newsletterField = page.getByTestId('account-newsletter');
    this.ordersField = page.getByTestId('account-orders');
    this.wishlistField = page.getByTestId('account-wishlist');
    this.addressesField = page.getByTestId('account-addresses');
    this.paymentsField = page.getByTestId('account-payments');
  }

  async updateName(value: string): Promise<void> {
    await this.nameField.fill(value);
  }

  async updateEmail(value: string): Promise<void> {
    await this.emailField.fill(value);
  }

  async updatePhone(value: string): Promise<void> {
    await this.phoneField.fill(value);
  }

  async updateStreet(value: string): Promise<void> {
    await this.streetField.fill(value);
  }

  async updateCity(value: string): Promise<void> {
    await this.cityField.fill(value);
  }

  async updatePostcode(value: string): Promise<void> {
    await this.postcodeField.fill(value);
  }

  async updateCountry(value: string): Promise<void> {
    await this.countryField.fill(value);
  }

  async updateNewsletter(value: string): Promise<void> {
    await this.newsletterField.fill(value);
  }

  async updateOrders(value: string): Promise<void> {
    await this.ordersField.fill(value);
  }

  async updateWishlist(value: string): Promise<void> {
    await this.wishlistField.fill(value);
  }

  async updateAddresses(value: string): Promise<void> {
    await this.addressesField.fill(value);
  }

  async updatePayments(value: string): Promise<void> {
    await this.paymentsField.fill(value);
  }
}
