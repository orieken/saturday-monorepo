import { Atlas } from '../domain/model';
import { DATA_PLACEHOLDER, TEMPLATE } from './template';

/**
 * Embeds the atlas in the page as JSON inside a script element. Escaping `<`
 * keeps a selector such as `</script>` in the scanned suite from closing it.
 */
export function renderAtlasPage(atlas: Atlas): string {
  const json = JSON.stringify(atlas).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  return TEMPLATE.replace(DATA_PLACEHOLDER, () => json);
}
