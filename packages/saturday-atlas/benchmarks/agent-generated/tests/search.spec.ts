import { test, expect } from '@playwright/test';
import { login } from './helpers/actions';

test.describe('Product search', () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.goto('/products');
  });

  test('search filters products by name', async ({ page }) => {
    const searchTerm = 'shirt';
    await page.getByRole('searchbox').fill(searchTerm);
    await page.getByRole('searchbox').press('Enter');

    const cards = page.getByTestId('product-card');
    await expect(cards.first()).toBeVisible();
    for (const card of await cards.all()) {
      await expect(card).toContainText(new RegExp(searchTerm, 'i'));
    }
  });

  test('search with no matches shows an empty state', async ({ page }) => {
    await page.getByRole('searchbox').fill('zzz-no-such-product-zzz');
    await page.getByRole('searchbox').press('Enter');

    await expect(page.getByTestId('product-card')).toHaveCount(0);
    await expect(page.getByText(/no products found/i)).toBeVisible();
  });
});
