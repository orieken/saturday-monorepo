import { cartPage } from './cart.page';

export const productPage = {
  title: 'h1',

  addToCart(): void {
    // SMELL CY-2: a selector written inline in an action instead of a named selector above.
    cy.get('.add-to-cart').click();
    // SMELL CY-3: a fixed wait for the cart badge animation.
    cy.wait(500);
  },

  /** SMELL CY-5: a page module that drives the next page itself. */
  goToCart(): void {
    cy.get('a[href="/cart"]').click();
    cartPage.shouldBeOpen();
  },
};
