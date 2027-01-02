import { BasePage, BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';
import { PriceTag } from './elements/price-tag.element';
import { CHECKOUT_COPY } from '../../features/step_definitions/checkout.steps';

/** Imports a constant from a step file: the model now depends on the tests. */
export class CheckoutPage extends BasePage {
  get containerSelector() { return 'main'; }
  get path() { return '/checkout'; }

  constructor(page: Page, site: BaseSite) {
    super(page, site);
  }

  protected initializeElements(): void {
    this.registerElement('total', PriceTag, '[data-testid="order-total"]');
    // Literal markup in a selector string, on purpose: proves the rendered atlas
    // page shows this as text and runs no script (see tests/page.spec.ts).
    this.registerElement('scriptProbe', PriceTag, '[data-testid="<script>alert(1)</script>"]');
  }
  protected initializeFilters(): void {}

  async heading(): Promise<string> {
    return (await this.page.getByRole('heading').textContent()) ?? CHECKOUT_COPY;
  }
}
