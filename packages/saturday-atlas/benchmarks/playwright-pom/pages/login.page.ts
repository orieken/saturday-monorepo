import { expect, Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/header.component';

export class LoginPage {
  readonly header: HeaderComponent;
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.header = new HeaderComponent(page);
    this.username = page.getByLabel('Username');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async signIn(user: string, secret: string): Promise<void> {
    await this.username.fill(user);
    await this.password.fill(secret);
    await this.submit.click();
    // SMELL PW-4: the page object asserts instead of returning state to the test.
    await expect(this.page.getByText('Welcome back')).toBeVisible();
  }
}
