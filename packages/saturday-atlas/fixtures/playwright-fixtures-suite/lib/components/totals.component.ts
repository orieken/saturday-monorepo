import { CheckoutPage } from '../pages/checkout.page';

/** Deliberately wrong-direction: a partial must not depend on a page. */
export class TotalsComponent {
  constructor(private readonly checkoutPage: CheckoutPage) {}

  async display(): Promise<string | null> {
    return this.checkoutPage.total();
  }
}
