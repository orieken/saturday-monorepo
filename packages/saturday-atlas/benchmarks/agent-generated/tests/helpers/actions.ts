import { expect, type Page } from '@playwright/test';
import { validUser, shippingAddress } from './test-data';

export async function login(page: Page, username = validUser.username, password = validUser.password) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

export async function addProductToCart(page: Page, productName: string) {
  await page.goto('/products');
  const card = page.getByTestId('product-card').filter({ hasText: productName });
  await card.getByRole('button', { name: 'Add to cart' }).click();
}

export async function addFirstProductToCart(page: Page) {
  await page.goto('/products');
  const card = page.getByTestId('product-card').first();
  await expect(card).toBeVisible();
  const name = (await card.getByRole('heading').textContent())?.trim() ?? '';
  await card.getByRole('button', { name: 'Add to cart' }).click();
  return name;
}

export async function fillShippingForm(page: Page, data = shippingAddress) {
  await page.getByLabel('Full name').fill(data.fullName);
  await page.getByLabel('Address').fill(data.address);
  await page.getByLabel('City').fill(data.city);
  await page.getByLabel(/postal code|zip/i).fill(data.postalCode);
  await page.getByLabel('Country').fill(data.country);
}

export function parsePrice(text: string | null): number {
  return Number((text ?? '').replace(/[^0-9.]/g, ''));
}
