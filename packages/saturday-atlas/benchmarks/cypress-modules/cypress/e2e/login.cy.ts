/** Clean: the spec talks only to a custom command. */
describe('sign in', () => {
  it('a known user can sign in', () => {
    cy.signIn('ada', 'not-a-real-secret');
  });
});
