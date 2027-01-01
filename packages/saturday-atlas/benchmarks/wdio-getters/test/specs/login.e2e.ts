import LoginPage from '../pageobjects/login.page';

/** Clean: the spec talks only to the page object. */
describe('sign in', () => {
  it('a known user can sign in', async () => {
    await LoginPage.open();
    await LoginPage.signIn('ada', 'not-a-real-secret');
  });
});
