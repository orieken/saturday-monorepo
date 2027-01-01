import { test } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

/** Clean: the test talks only to the page object. */
test('a known user can sign in', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn('ada', 'not-a-real-secret');
});
