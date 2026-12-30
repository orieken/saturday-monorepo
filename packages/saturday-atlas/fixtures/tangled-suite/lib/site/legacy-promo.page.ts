import { BasePage, BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';

/** Registered with the site, reached by no test and no flow. */
export class LegacyPromoPage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/promo'; }
  constructor(page: Page, site: BaseSite) { super(page, site); }
  protected initializeElements(): void {}
  protected initializeFilters(): void {}
}
