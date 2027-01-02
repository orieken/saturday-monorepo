import { $ } from '@wdio/globals';
import Page from './page';

/** Clean: elements are getters that return $(...), the way WebdriverIO registers an element. */
class LoginPage extends Page {
  public get inputUsername() {
    return $('#username');
  }

  public get inputPassword() {
    return $('#password');
  }

  public get btnSubmit() {
    return $('button[type="submit"]');
  }

  public async signIn(user: string, secret: string) {
    await this.inputUsername.setValue(user);
    await this.inputPassword.setValue(secret);
    await this.btnSubmit.click();
  }

  public open() {
    return super.open('login');
  }
}

export default new LoginPage();
