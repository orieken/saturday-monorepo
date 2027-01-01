import { cartPage } from '../pages/cart.page';

describe('checkout', () => {
  it('a signed-in shopper can buy the first product', () => {
    cy.buyFirstProduct('ada', 'not-a-real-secret');
    cy.get(cartPage.total).should('have.text', '$0.00');
  });

  it('the pay button is disabled until terms are accepted', () => {
    cy.buyFirstProduct('ada', 'not-a-real-secret');
    // SMELL CY-7: the spec drives the browser itself instead of asking a page module or command.
    cy.get('[data-test=terms]').uncheck();
    // SMELL CY-8: a fixed wait in a spec.
    cy.wait(1000);
    cy.contains('button', 'Pay').should('be.disabled');
  });

  it('an empty cart shows the empty state', () => {
    // SMELL CY-9 (proposed rule app-action): seeds state through the app's store, not the UI.
    cy.window().its('store').invoke('dispatch', { type: 'cart/clear' });
    cy.visit('/cart');
    cy.contains('Your cart is empty');
  });
});
