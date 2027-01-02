import { BasePage, BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';
import { BadgeElement as PromoBadge } from './elements/badge-a.element';

/** Registered with the site, reached by no test and no flow. */
export class LegacyPromoPage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/promo'; }
  constructor(page: Page, site: BaseSite) { super(page, site); }
  protected initializeElements(): void {
    this.registerElement('badge', PromoBadge, '[data-testid="promo-badge"]');
  }
  protected initializeFilters(): void {}
}
