import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LoginFlow } from './login.flow';
import type { BaseSite } from '@orieken/saturday-core';

function buildStubSite() {
  const calls: string[] = [];
  const loginPage = {
    navigate: async () => {
      calls.push('navigate');
    },
    login: async (email: string, password: string) => {
      calls.push(`login:${email}:${password}`);
    },
  };
  const site = {
    getPage: (name: string) => {
      assert.equal(name, 'loginPage');
      return loginPage;
    },
  };
  return { site, calls };
}

test('LoginFlow navigates to the login page then logs in with the given credentials', async () => {
  const { site, calls } = buildStubSite();
  const flow = new LoginFlow(site as unknown as BaseSite);

  await flow.execute({ email: 'wizard@example.com', password: 'abracadabra' });

  assert.deepEqual(calls, ['navigate', 'login:wizard@example.com:abracadabra']);
});
