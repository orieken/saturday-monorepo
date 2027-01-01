import { BasePage, ButtonElement, InputElement } from '@orieken/saturday-core';

export class LoginPage extends BasePage {
  containerSelector = 'form[aria-label="Sign in"]';
  path = '/login';

  protected initializeElements(): void {
    this.registerElement('username', InputElement, 'input[name="username"]');
    this.registerElement('password', InputElement, 'input[name="password"]');
    this.registerElement('signIn', ButtonElement, 'button[type="submit"]');
    this.registerElement('error', ButtonElement, '[role="alert"]');
  }

  protected initializeFilters(): void {}

  async signIn(username: string, password: string): Promise<void> {
    await this.getElement<InputElement>('username').fill(username);
    await this.getElement<InputElement>('password').fill(password);
    await this.getElement<ButtonElement>('signIn').click();
  }

  async errorText(): Promise<string> {
    return this.getElement<ButtonElement>('error').getText();
  }

  async isUsernameMarkedInvalid(): Promise<boolean> {
    return (await this.getElement<InputElement>('username').getAttribute('aria-invalid')) === 'true';
  }
}
