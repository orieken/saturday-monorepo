import { BasePage, BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';
import { PriceTag } from './elements';
import { BadgeElement } from './elements/badge-b.element';

/** Deliberately oversized: more public members than the god-page limit allows. */
export class KingdomWikiPage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/wiki'; }

  constructor(page: Page, site: BaseSite) {
    super(page, site);
  }

  protected initializeElements(): void {
    this.registerElement('total', PriceTag, '[data-testid="wiki-total"]');
    this.registerElement('badge', BadgeElement, '[data-testid="badge-b"]');
  }
  protected initializeFilters(): void {}

  async openScroll01(): Promise<void> {}
  async openScroll02(): Promise<void> {}
  async openScroll03(): Promise<void> {}
  async openScroll04(): Promise<void> {}
  async openScroll05(): Promise<void> {}
  async openScroll06(): Promise<void> {}
  async openScroll07(): Promise<void> {}
  async openScroll08(): Promise<void> {}
  async openScroll09(): Promise<void> {}
  async openScroll10(): Promise<void> {}
  async openScroll11(): Promise<void> {}
  async openScroll12(): Promise<void> {}
  async openScroll13(): Promise<void> {}
  async openScroll14(): Promise<void> {}
  async openScroll15(): Promise<void> {}
  async openScroll16(): Promise<void> {}
  async openScroll17(): Promise<void> {}
  async openScroll18(): Promise<void> {}
  async openScroll19(): Promise<void> {}
  async openScroll20(): Promise<void> {}
}
