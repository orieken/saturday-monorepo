import { BaseFlow } from '@orieken/saturday-core';
import type { HomePage } from '../home.page';
import type { KingdomWikiPage } from '../kingdom-wiki.page';

export class LoginFlow extends BaseFlow {
  async execute(): Promise<void> {
    this.getPage<HomePage>('homePage');
    this.getPage<KingdomWikiPage>('wikiPage');
  }
}
