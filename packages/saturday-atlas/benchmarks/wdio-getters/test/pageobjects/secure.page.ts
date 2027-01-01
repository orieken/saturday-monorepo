import { $, expect } from '@wdio/globals';
import Page from './page';

class SecurePage extends Page {
  public get flashAlert() {
    return $('#flash');
  }

  /** SMELL WD-4: the page object asserts instead of returning state to the spec. */
  public async expectWelcome() {
    await expect(this.flashAlert).toHaveText(expect.stringContaining('Welcome back'));
  }
}

export default new SecurePage();
