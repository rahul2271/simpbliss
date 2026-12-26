// lib/metafieldKeys.js — the text metafields on a product, each with the keys we will accept.
// If you named a field slightly differently in Shopify (for example "how_to_use_" or "usage"),
// it is still found. The first key that has a value wins. Namespace is `custom` unless written "ns:key".
export const TEXT_FIELDS = {
  shortSubtitle: ['short_subtitle', 'subtitle', 'tagline', 'short_description'],
  topNotes: ['top_notes', 'top_note', 'top'],
  heartNotes: ['heart_notes', 'heart_note', 'middle_notes', 'mid_notes', 'heart'],
  baseNotes: ['base_notes', 'base_note', 'base'],
  ingredients: ['ingredients', 'ingredient'],
  keyBenefits: ['key_benefits', 'benefits'],
  keyFeatures: ['key_features', 'features'],
  howToUse: ['usage_steps', 'how_to_use', 'how_to_use_', 'howtouse', 'how_to_apply', 'usage', 'directions', 'my_fields:how_to_use_'],
  helpsWith: ['helps_with'],
  worksBestFor: ['works_best_for'],
  badges: ['badges'],
  fullIngredients: ['full_ingredients'],
  additionalInfo: ['additional_info', 'additional_information'],
  seasons: ['seasons', 'season'],
  occasions: ['occasions', 'occasion'],
  seasonNote: ['season_occasion_note', 'season_and_occasion_note', 'season_occasion'],
  whyChooseUs: ['why_choose_us', 'why_choose_us_', 'why_choose_us1', 'whychooseus', 'why_choose'],
  aboutProducts: ['about_products', 'about_our_products', 'about_product', 'about_products_'],
};

const split = (c) => (c.includes(':') ? c.split(':') : ['custom', c]);

// GraphQL lines: howToUse__0: metafield(namespace: "custom", key: "how_to_use") { value }  ...
export function textFieldsQuery() {
  return Object.entries(TEXT_FIELDS)
    .flatMap(([alias, keys]) => keys.map((k, i) => {
      const [ns, key] = split(k);
      return `      ${alias}__${i}: metafield(namespace: "${ns}", key: "${key}") { value }`;
    }))
    .join('\n');
}

// "List" type metafields arrive as '["a","b"]'. Turn that into one item per line.
// These four are read item by item (toList), so they stay as they are.
const KEEP_AS_LIST = ['helpsWith', 'badges', 'seasons', 'occasions'];
function plain(value) {
  try {
    const v = JSON.parse(value);
    if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean).join('\n');
  } catch (e) {}
  return value;
}

// Picks the first candidate that has a value and stores it under the plain alias (product.howToUse).
// `product.__matched.howToUse` remembers which key it was (used by /debug/metafields).
export function normalizeAliases(product) {
  if (!product) return product;
  product.__matched = {};
  for (const [alias, keys] of Object.entries(TEXT_FIELDS)) {
    for (let i = 0; i < keys.length; i++) {
      const m = product[`${alias}__${i}`];
      const value = m?.value && (KEEP_AS_LIST.includes(alias) ? m.value : plain(m.value));
      if (value && String(value).trim()) {
        product[alias] = { ...m, value };
        product.__matched[alias] = split(keys[i]).join('.');
        break;
      }
    }
  }
  return product;
}
