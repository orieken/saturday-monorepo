import { test } from '../fixtures';

test('completes checkout', async ({ shop }) => {
  await shop.inventory.addFirstToCart();
  await shop.checkout.total();
});
