import { BaseElement } from '@orieken/saturday-core';

/** Same name as elements/badge-a.element.ts, on purpose: two classes, one name. */
export class BadgeElement extends BaseElement {
  async labelB(): Promise<string> {
    return this.getText();
  }
}
