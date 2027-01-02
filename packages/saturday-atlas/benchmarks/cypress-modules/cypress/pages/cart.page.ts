export const cartPage = {
  total: '[data-test=cart-total]',
  checkoutButton: '[data-test=checkout]',

  /** SMELL CY-4: the page module asserts instead of leaving assertions to the spec. */
  shouldBeOpen(): void {
    cy.url().should('include', '/cart');
    cy.get(this.total).should('be.visible');
  },

  /** SMELL CY-1: a page module calls a custom command, which itself uses this page. */
  checkoutAsGuest(): void {
    cy.checkoutAsGuest();
  },
};
