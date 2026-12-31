import { BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';
import { HomePage } from './home.page';
import { CartPage } from './cart.page';
import { CheckoutPage } from './checkout.page';
import { LegacyPromoPage } from './legacy-promo.page';
import { KingdomWikiPage } from './kingdom-wiki.page';
import { CheckoutFlow } from './flows/checkout.flow';
import { LoginFlow } from './flows/login.flow';

export class Shop extends BaseSite {
  constructor(page: Page) {
    super(page, 'http://localhost:8000');
  }

  protected initializePages(): void {
    this.registerPage('homePage', HomePage);
    this.registerPage('cartPage', CartPage);
    this.registerPage('checkoutPage', CheckoutPage);
    this.registerPage('legacyPromoPage', LegacyPromoPage);
    this.registerPage('wikiPage', KingdomWikiPage);
  }

  protected initializeFlows(): void {
    this.registerFlow('checkout', CheckoutFlow);
    this.registerFlow('login', LoginFlow);
  }

  get homePage(): HomePage { return this.getPage<HomePage>('homePage'); }
  get cartPage(): CartPage { return this.getPage<CartPage>('cartPage'); }
  get checkoutPage(): CheckoutPage { return this.getPage<CheckoutPage>('checkoutPage'); }
  get checkout(): CheckoutFlow { return this.getFlow<CheckoutFlow>('checkout'); }
  get login(): LoginFlow { return this.getFlow<LoginFlow>('login'); }
}
