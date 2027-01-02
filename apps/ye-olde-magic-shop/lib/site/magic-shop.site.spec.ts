import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MagicShop } from './magic-shop.site';
import { LoginFlow } from './flows/login.flow';
import { CheckoutFlow } from './flows/checkout.flow';
import type { Page } from '@playwright/test';

function buildStubPage(): Page {
  return {
    locator: () => ({}),
  } as unknown as Page;
}

test('MagicShop resolves loginFlow and checkoutFlow through registerFlow/getFlow with no runtime error', () => {
  const shop = new MagicShop(buildStubPage());

  assert.ok(shop.loginFlow instanceof LoginFlow);
  assert.ok(shop.checkoutFlow instanceof CheckoutFlow);
});
