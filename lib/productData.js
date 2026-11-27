// lib/productData.js — GraphQL for the product page + a parser that turns the
// raw Shopify response into a clean object for the UI. Every metafield here is
// optional: if it is empty in Shopify, that section simply does not render.

export const PRODUCT_QUERY = `
  query getProduct($handle: String!) {
    product(handle: $handle) {
      id
      title
      handle
      description
      descriptionHtml
      vendor
      productType
      seo { title description }
      priceRange { minVariantPrice { amount currencyCode } }
      compareAtPriceRange { maxVariantPrice { amount currencyCode } }
      images(first: 12) { edges { node { url altText } } }
      options { name values }
      variants(first: 25) {
        edges {
          node {
            id title sku availableForSale
            selectedOptions { name value }
            price { amount currencyCode }
            compareAtPrice { amount currencyCode }
            image { url altText }
          }
        }
      }

      # --- metafields you already have ---
      topNotes: metafield(namespace: "custom", key: "top_notes") { value }
      heartNotes: metafield(namespace: "custom", key: "heart_notes") { value }
      baseNotes: metafield(namespace: "custom", key: "base_notes") { value }
      ingredients: metafield(namespace: "custom", key: "ingredients") { value }
      shortSubtitle: metafield(namespace: "custom", key: "short_subtitle") { value }
      keyBenefits: metafield(namespace: "custom", key: "key_benefits") { value }
      keyFeatures: metafield(namespace: "custom", key: "key_features") { value }
      howToUse: metafield(namespace: "custom", key: "how_to_use") { value }

      # --- new metafields (see SHOPIFY-SETUP.md) ---
      helpsWith: metafield(namespace: "custom", key: "helps_with") { value }
      worksBestFor: metafield(namespace: "custom", key: "works_best_for") { value }
      scentFamily: metafield(namespace: "custom", key: "scent_family") { value }
      badges: metafield(namespace: "custom", key: "badges") { value }
      fullIngredients: metafield(namespace: "custom", key: "full_ingredients") { value }
      longevityScore: metafield(namespace: "custom", key: "longevity_score") { value }
      projectionScore: metafield(namespace: "custom", key: "projection_score") { value }
      intensityScore: metafield(namespace: "custom", key: "intensity_score") { value }
      faqs: metafield(namespace: "custom", key: "faqs") {
        references(first: 12) { nodes { ... on Metaobject { fields { key value } } } }
      }
      reviews: metafield(namespace: "custom", key: "reviews") {
        references(first: 50) { nodes { ... on Metaobject { fields { key value } } } }
      }
      bundleProducts: metafield(namespace: "custom", key: "bundle_products") {
        references(first: 3) {
          nodes {
            ... on Product {
              id title handle
              featuredImage { url altText }
              variants(first: 1) { edges { node { id availableForSale price { amount } compareAtPrice { amount } } } }
            }
          }
        }
      }
    }
  }
`;

export const RECOMMENDATIONS_QUERY = `
  query getRecommendations($id: ID!) {
    productRecommendations(productId: $id) {
      id title handle
      images(first: 2) { edges { node { url altText } } }
      priceRange { minVariantPrice { amount } }
      compareAtPriceRange { maxVariantPrice { amount } }
    }
  }
`;

const toList = (m) => {
  const raw = m?.value;
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  } catch (e) {}
  return String(raw).split('\n').map((s) => s.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean);
};

const fieldsOf = (node) => Object.fromEntries((node?.fields || []).map((f) => [f.key, f.value]));
const score = (m) => {
  const n = parseInt(m?.value, 10);
  return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : null;
};
const price = (p) => (p?.amount != null ? parseFloat(p.amount) : null);

export function parseProduct(p) {
  const images = (p.images?.edges || []).map(({ node }) => ({ url: node.url, alt: node.altText || p.title }));

  const variants = (p.variants?.edges || []).map(({ node: v }) => ({
    id: v.id,
    title: v.title,
    sku: v.sku,
    available: v.availableForSale !== false,
    price: price(v.price) ?? 0,
    compareAt: price(v.compareAtPrice),
    image: v.image?.url || null,
    options: v.selectedOptions || [],
  }));

  // Reviews come from "review" metaobjects the owner adds in Shopify (real reviews only)
  const reviews = (p.reviews?.references?.nodes || [])
    .map(fieldsOf)
    .map((f) => ({
      name: (f.reviewer_name || 'Customer').trim(),
      rating: Math.min(5, Math.max(1, parseInt(f.rating, 10) || 0)),
      title: (f.title || '').trim(),
      body: (f.body || '').trim(),
      date: f.review_date || '',
      verified: String(f.verified).toLowerCase() === 'true',
    }))
    .filter((r) => r.rating >= 1 && (r.body || r.title))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: reviews.filter((r) => r.rating === s).length }));
  const rating = reviews.length
    ? { avg: reviews.reduce((t, r) => t + r.rating, 0) / reviews.length, count: reviews.length, dist }
    : null;

  const faqs = (p.faqs?.references?.nodes || [])
    .map(fieldsOf)
    .map((f) => ({ q: (f.question || '').trim(), a: (f.answer || '').trim() }))
    .filter((f) => f.q && f.a);

  const bundle = (p.bundleProducts?.references?.nodes || [])
    .filter((n) => n?.handle)
    .map((n) => {
      const v = n.variants?.edges?.[0]?.node;
      return {
        id: n.id, title: n.title, handle: n.handle,
        image: n.featuredImage?.url || null,
        variantId: v?.id,
        available: v?.availableForSale !== false && !!v?.id,
        price: price(v?.price) ?? 0,
        compareAt: price(v?.compareAtPrice),
      };
    });

  const scores = {
    longevity: score(p.longevityScore),
    projection: score(p.projectionScore),
    intensity: score(p.intensityScore),
  };

  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    subtitle: p.shortSubtitle?.value || '',
    description: p.description || '',
    descriptionHtml: p.descriptionHtml || '',
    images,
    variants,
    hasOptions: variants.length > 1,
    optionName: p.options?.[0]?.name || 'Size',
    notes: { top: p.topNotes?.value || '', heart: p.heartNotes?.value || '', base: p.baseNotes?.value || '' },
    helpsWith: toList(p.helpsWith),
    worksBestFor: p.worksBestFor?.value || '',
    scentFamily: p.scentFamily?.value || '',
    badges: toList(p.badges),
    keyBenefits: p.keyBenefits?.value || '',
    keyFeatures: p.keyFeatures?.value || '',
    howToUse: p.howToUse?.value || '',
    ingredients: p.ingredients?.value || '',
    fullIngredients: p.fullIngredients?.value || '',
    scores: Object.values(scores).some(Boolean) ? scores : null,
    faqs,
    reviews,
    rating,
    bundle,
    fallbackPrice: price(p.priceRange?.minVariantPrice) ?? 0,
  };
}

export function parseRecommendations(list = []) {
  return (list || []).slice(0, 8).map((r) => ({
    id: r.id,
    title: r.title,
    handle: r.handle,
    image: r.images?.edges?.[0]?.node?.url || null,
    image2: r.images?.edges?.[1]?.node?.url || null,
    price: price(r.priceRange?.minVariantPrice) ?? 0,
    compareAt: price(r.compareAtPriceRange?.maxVariantPrice),
  }));
}
