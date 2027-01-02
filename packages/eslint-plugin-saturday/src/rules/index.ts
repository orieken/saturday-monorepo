import { assertionInModel } from './assertion-in-model';
import { testBypassesModel } from './test-bypasses-model';

/** Every shipped rule, keyed by its bare id — the `saturday/` prefix is the consumer's to add. */
export const rules = {
  'test-bypasses-model': testBypassesModel,
  'assertion-in-model': assertionInModel,
};
