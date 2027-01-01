import { $ } from '@wdio/globals';
import Page from './page';

/** SMELL WD-6: one page object for every account screen, 24 public members. */
class AccountPage extends Page {
  public get nameField() {
    return $("[data-test=account-name]");
  }

  public get emailField() {
    return $("[data-test=account-email]");
  }

  public get phoneField() {
    return $("[data-test=account-phone]");
  }

  public get streetField() {
    return $("[data-test=account-street]");
  }

  public get cityField() {
    return $("[data-test=account-city]");
  }

  public get postcodeField() {
    return $("[data-test=account-postcode]");
  }

  public get countryField() {
    return $("[data-test=account-country]");
  }

  public get newsletterField() {
    return $("[data-test=account-newsletter]");
  }

  public get ordersField() {
    return $("[data-test=account-orders]");
  }

  public get wishlistField() {
    return $("[data-test=account-wishlist]");
  }

  public get addressesField() {
    return $("[data-test=account-addresses]");
  }

  public get paymentsField() {
    return $("[data-test=account-payments]");
  }

  public async updateName(value: string) {
    await this.nameField.setValue(value);
  }

  public async updateEmail(value: string) {
    await this.emailField.setValue(value);
  }

  public async updatePhone(value: string) {
    await this.phoneField.setValue(value);
  }

  public async updateStreet(value: string) {
    await this.streetField.setValue(value);
  }

  public async updateCity(value: string) {
    await this.cityField.setValue(value);
  }

  public async updatePostcode(value: string) {
    await this.postcodeField.setValue(value);
  }

  public async updateCountry(value: string) {
    await this.countryField.setValue(value);
  }

  public async updateNewsletter(value: string) {
    await this.newsletterField.setValue(value);
  }

  public async updateOrders(value: string) {
    await this.ordersField.setValue(value);
  }

  public async updateWishlist(value: string) {
    await this.wishlistField.setValue(value);
  }

  public async updateAddresses(value: string) {
    await this.addressesField.setValue(value);
  }

  public async updatePayments(value: string) {
    await this.paymentsField.setValue(value);
  }

}

export default new AccountPage();
