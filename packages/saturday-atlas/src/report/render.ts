import { Atlas } from '../domain/model';
import { Review } from '../domain/review';
import { DATA_PLACEHOLDER, TEMPLATE } from './template';

/**
 * Embeds the atlas (and, when a review ran, the validated Review) in the page as JSON inside a
 * script element. Escaping `<` keeps a selector such as `</script>` in the scanned suite from
 * closing it. review is already schema- and map-validated by review/validate-output.ts before it
 * reaches here, so it is embedded as-is rather than through a separate view-model.
 */
export function renderAtlasPage(atlas: Atlas, review?: Review): string {
  const json = JSON.stringify({ atlas, review: review ?? null }).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return TEMPLATE.replace(DATA_PLACEHOLDER, () => json);
}
