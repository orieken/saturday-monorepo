import { BaseSite } from '@orieken/saturday-core';
import { Page } from '@playwright/test';
import { CartPage } from './pages/cart.page';
import { CheckoutPage } from './pages/checkout.page';
import { ConfirmationPage } from './pages/confirmation.page';
import { LoginPage } from './pages/login.page';
import { ProductsPage } from './pages/products.page';
import { FillCartFlow } from './flows/fill-cart.flow';
import { ReachCheckoutFlow } from './flows/reach-checkout.flow';
import { SignInFlow } from './flows/sign-in.flow';

export class Shop extends BaseSite {
  constructor(page: Page, baseUrl: string) {
    super(page, baseUrl);
  }

  protected initializePages(): void {
    this.registerPage('loginPage', LoginPage);
    this.registerPage('productsPage', ProductsPage);
    this.registerPage('cartPage', CartPage);
    this.registerPage('checkoutPage', CheckoutPage);
    this.registerPage('confirmationPage', ConfirmationPage);
  }

  protected initializeFlows(): void {
    this.registerFlow('signIn', SignInFlow);
    this.registerFlow('fillCart', FillCartFlow);
    this.registerFlow('reachCheckout', ReachCheckoutFlow);
  }

  get loginPage(): LoginPage { return this.getPage<LoginPage>('loginPage'); }
  get productsPage(): ProductsPage { return this.getPage<ProductsPage>('productsPage'); }
  get cartPage(): CartPage { return this.getPage<CartPage>('cartPage'); }
  get checkoutPage(): CheckoutPage { return this.getPage<CheckoutPage>('checkoutPage'); }
  get confirmationPage(): ConfirmationPage { return this.getPage<ConfirmationPage>('confirmationPage'); }
  get signIn(): SignInFlow { return this.getFlow<SignInFlow>('signIn'); }
  get fillCart(): FillCartFlow { return this.getFlow<FillCartFlow>('fillCart'); }
  get reachCheckout(): ReachCheckoutFlow { return this.getFlow<ReachCheckoutFlow>('reachCheckout'); }
}
