/** A Cypress page module: an exported object of selectors and actions, no class. */
export const loginPage = {
  username: '[data-test=username]',
  password: '[data-test=password]',
  submit: '[data-test=sign-in]',

  visit(): void {
    cy.visit('/login');
  },

  signIn(user: string, secret: string): void {
    cy.get(this.username).type(user);
    cy.get(this.password).type(secret, { log: false });
    cy.get(this.submit).click();
  },
};
