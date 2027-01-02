import { BaseFlow } from '@orieken/saturday-core';
import type { LoginPage } from '../login.page';

export interface LoginFlowParams {
  email: string;
  password: string;
}

/**
 * Navigate to the login page and log in with the given credentials.
 */
export class LoginFlow extends BaseFlow {
  async execute(params?: Record<string, unknown>): Promise<void> {
    const { email, password } = params as unknown as LoginFlowParams;
    const login = this.getPage<LoginPage>('loginPage');
    await login.navigate();
    await login.login(email, password);
  }
}
