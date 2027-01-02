import { cartPage } from '../pages/cart.page';
import { loginPage } from '../pages/login.page';
import { productPage } from '../pages/product.page';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      signIn(user: string, secret: string): Chainable<void>;
      buyFirstProduct(user: string, secret: string): Chainable<void>;
      checkoutAsGuest(): Chainable<void>;
    }
  }
}

/** Custom commands: Cypress's flow layer. These point the right way, down to page modules. */
Cypress.Commands.add('signIn', (user: string, secret: string) => {
  loginPage.visit();
  loginPage.signIn(user, secret);
});

Cypress.Commands.add('buyFirstProduct', (user: string, secret: string) => {
  cy.signIn(user, secret);
  productPage.addToCart();
  cy.get(cartPage.checkoutButton).click();
});

Cypress.Commands.add('checkoutAsGuest', () => {
  cy.get(cartPage.checkoutButton).click();
});
