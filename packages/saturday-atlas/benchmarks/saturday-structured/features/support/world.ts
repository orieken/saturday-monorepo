import { IWorldOptions, setWorldConstructor } from '@cucumber/cucumber';
import { SaturdayWorld } from '@orieken/saturday-cucumber';
import { Shop } from '../../lib/site/shop.site';

/** What a step sees as `this`. Steps import this interface, never the World class. */
export interface ShopWorld extends SaturdayWorld {
  site: Shop;
  singleItemTotal: number;
}

class ShopWorldImpl extends SaturdayWorld implements ShopWorld {
  site!: Shop;
  singleItemTotal = 0;

  constructor(options: IWorldOptions) {
    super(options);
  }

  override initializeManagers(): void {
    super.initializeManagers();
    if (this.page) this.site = new Shop(this.page, process.env.SHOP_URL ?? 'http://localhost:3000');
  }
}

setWorldConstructor(ShopWorldImpl);
