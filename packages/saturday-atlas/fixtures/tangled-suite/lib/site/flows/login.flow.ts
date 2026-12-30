import { BaseFlow } from '@orieken/saturday-core';
import type { HomePage } from '../home.page';

export class LoginFlow extends BaseFlow {
  async execute(): Promise<void> {
    this.getPage<HomePage>('homePage');
  }
}
