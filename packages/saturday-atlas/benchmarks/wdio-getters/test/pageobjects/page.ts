import { browser } from '@wdio/globals';

/** The WebdriverIO boilerplate's shared base: every page object extends it. */
export default class Page {
  public open(path: string) {
    return browser.url(`https://shop.example.test/${path}`);
  }
}
