import { BasePage, InputElement } from '@orieken/saturday-core';
import { ProductListElement } from '../elements/product-list.element';

export class ProductsPage extends BasePage {
  containerSelector = 'main[data-page="products"]';
  path = '/products';

  protected initializeElements(): void {
    this.registerElement('search', InputElement, 'input[type="search"]');
    this.registerElement('products', ProductListElement, '[data-testid="product-card"]');
  }

  protected initializeFilters(): void {}

  async search(term: string): Promise<void> {
    await this.getElement<InputElement>('search').fill(term);
    await this.getElement<InputElement>('search').getLocator().press('Enter');
  }

  async productNames(): Promise<string[]> {
    return this.getElement<ProductListElement>('products').names();
  }

  async addFirstProductToCart(): Promise<string> {
    return this.getElement<ProductListElement>('products').addFirstToCart();
  }
}
