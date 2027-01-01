import { test, expect } from '@playwright/test';
import { login } from './helpers/actions';

test.describe('Login', () => {
  test('user can log in with valid credentials', async ({ page }) => {
    await login(page);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByRole('button', { name: /log ?out|sign ?out/i })).toBeVisible();
  });

  test('shows an error for an invalid password', async ({ page }) => {
    await login(page, 'testuser', 'wrong-password');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('alert')).toContainText(/invalid|incorrect/i);
  });

  test('requires username and password', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByLabel('Username')).toHaveAttribute('aria-invalid', 'true');
  });
});
