import { test as base } from '@playwright/test';
import { InventoryPage } from './lib/pages/inventory.page';
import { CheckoutPage } from './lib/pages/checkout.page';

interface ShopFixtures {
  shop: { inventory: InventoryPage; checkout: CheckoutPage };
}

export const test = base.extend<ShopFixtures>({
  shop: async ({ page }, use) => {
    await use({ inventory: new InventoryPage(page), checkout: new CheckoutPage(page) });
  },
});
