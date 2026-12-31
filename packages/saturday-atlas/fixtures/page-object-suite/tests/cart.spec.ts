import { test } from '@playwright/test';
import { CartActions } from '../lib/flows/cart.actions';

test('adding the first item shows the cart total', async ({ page }) => {
  const actions = new CartActions(page);
  await actions.addFirstItemAndOpenCart();
});
