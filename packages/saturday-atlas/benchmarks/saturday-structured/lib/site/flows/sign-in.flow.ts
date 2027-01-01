import { BaseFlow } from '@orieken/saturday-core';
import type { LoginPage } from '../pages/login.page';

export interface Credentials {
  username: string;
  password: string;
}

export class SignInFlow extends BaseFlow {
  async execute(credentials: Credentials): Promise<void> {
    const login = this.getPage<LoginPage>('loginPage');
    await login.visit();
    await login.signIn(credentials.username, credentials.password);
  }
}
