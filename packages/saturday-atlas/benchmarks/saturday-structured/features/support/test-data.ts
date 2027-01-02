import type { ShippingAddress } from '../../lib/site/pages/checkout.page';
import type { Credentials } from '../../lib/site/flows/sign-in.flow';

/** Credentials come from the environment only; a missing one fails loudly instead of guessing. */
export function shopperCredentials(): Credentials {
  const username = process.env.SHOP_USERNAME;
  const password = process.env.SHOP_PASSWORD;
  if (!username || !password) throw new Error('Set SHOP_USERNAME and SHOP_PASSWORD to run the shop suite.');
  return { username, password };
}

export const shippingAddress: ShippingAddress = {
  fullName: 'Jane Doe',
  address: '123 Main St',
  city: 'Springfield',
  postalCode: '12345',
  country: 'United States',
};
