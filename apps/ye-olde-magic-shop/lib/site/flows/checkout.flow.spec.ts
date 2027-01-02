import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CheckoutFlow } from './checkout.flow';
import type { BaseSite } from '@orieken/saturday-core';

function buildStubSite() {
  const calls: string[] = [];
  const homePage = {
    addFirstProductToCart: async () => {
      calls.push('addFirstProductToCart');
    },
    addRandomProductToCart: async () => {
      calls.push('addRandomProductToCart');
    },
    goToCart: async () => {
      calls.push('goToCart');
    },
  };
  const cartPage = {
    completeTransaction: async () => {
      calls.push('completeTransaction');
    },
  };
  const site = {
    getPage: (name: string) => {
      if (name === 'homePage') return homePage;
      if (name === 'cartPage') return cartPage;
      throw new Error(`unexpected page requested: ${name}`);
    },
  };
  return { site, calls };
}

test('CheckoutFlow adds the first product, goes to cart, and completes the transaction by default', async () => {
  const { site, calls } = buildStubSite();
  const flow = new CheckoutFlow(site as unknown as BaseSite);

  await flow.execute({});

  assert.deepEqual(calls, ['addFirstProductToCart', 'goToCart', 'completeTransaction']);
});

test('CheckoutFlow adds a random product when addProduct is "random"', async () => {
  const { site, calls } = buildStubSite();
  const flow = new CheckoutFlow(site as unknown as BaseSite);

  await flow.execute({ addProduct: 'random' });

  assert.deepEqual(calls, ['addRandomProductToCart', 'goToCart', 'completeTransaction']);
});
