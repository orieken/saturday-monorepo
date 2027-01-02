import { BaseElement } from '@orieken/saturday-core';

/** Same name as elements/badge-b.element.ts, on purpose: two classes, one name. */
export class BadgeElement extends BaseElement {
  async labelA(): Promise<string> {
    return this.getText();
  }
}
