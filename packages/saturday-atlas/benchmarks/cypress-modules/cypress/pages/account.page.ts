/** SMELL CY-6: one page module for every account screen, 24 public members. */
export const accountPage = {
  nameField: '[data-test=account-name]',
  emailField: '[data-test=account-email]',
  phoneField: '[data-test=account-phone]',
  streetField: '[data-test=account-street]',
  cityField: '[data-test=account-city]',
  postcodeField: '[data-test=account-postcode]',
  countryField: '[data-test=account-country]',
  newsletterField: '[data-test=account-newsletter]',
  ordersField: '[data-test=account-orders]',
  wishlistField: '[data-test=account-wishlist]',
  addressesField: '[data-test=account-addresses]',
  paymentsField: '[data-test=account-payments]',

  updateName(value: string): void {
    cy.get(this.nameField).clear().type(value);
  },

  updateEmail(value: string): void {
    cy.get(this.emailField).clear().type(value);
  },

  updatePhone(value: string): void {
    cy.get(this.phoneField).clear().type(value);
  },

  updateStreet(value: string): void {
    cy.get(this.streetField).clear().type(value);
  },

  updateCity(value: string): void {
    cy.get(this.cityField).clear().type(value);
  },

  updatePostcode(value: string): void {
    cy.get(this.postcodeField).clear().type(value);
  },

  updateCountry(value: string): void {
    cy.get(this.countryField).clear().type(value);
  },

  updateNewsletter(value: string): void {
    cy.get(this.newsletterField).clear().type(value);
  },

  updateOrders(value: string): void {
    cy.get(this.ordersField).clear().type(value);
  },

  updateWishlist(value: string): void {
    cy.get(this.wishlistField).clear().type(value);
  },

  updateAddresses(value: string): void {
    cy.get(this.addressesField).clear().type(value);
  },

  updatePayments(value: string): void {
    cy.get(this.paymentsField).clear().type(value);
  },
};
