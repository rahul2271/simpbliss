// lib/productData.js — GraphQL for the product page + a parser that turns the
// raw Shopify response into a clean object for the UI. Every metafield here is
// optional: if it is empty in Shopify, that section simply does not render.

import { textFieldsQuery } from './metafieldKeys';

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

      # --- text metafields: each tries a few key spellings (see lib/metafieldKeys.js) ---
${textFieldsQuery()}

      # --- other metafields ---

      scentFamily: metafield(namespace: "custom", key: "scent_family") { value }
      # rating written by review apps (Shopify Product Reviews, Judge.me, ...)
      appRating: metafield(namespace: "reviews", key: "rating") { value }
      appRatingCount: metafield(namespace: "reviews", key: "rating_count") { value }
      cornerVideo: metafield(namespace: "custom", key: "corner_video") {
        reference { ... on Video { alt sources { url mimeType } previewImage { url } } }
      }
      reels: metafield(namespace: "custom", key: "reels") {
        references(first: 8) { nodes { ... on Video { alt sources { url mimeType } previewImage { url } } } }
      }
      comparisonImage: metafield(namespace: "custom", key: "comparison_image") {
        reference { ... on MediaImage { image { url altText width height } } }
      }
      comparisonImageMobile: metafield(namespace: "custom", key: "comparison_image_mobile") {
        reference { ... on MediaImage { image { url altText width height } } }
      }
      offers: metafield(namespace: "custom", key: "offers") {
        references(first: 6) { nodes { ... on Metaobject { fields { key value } } } }
      }
      infographics: metafield(namespace: "custom", key: "infographics") {
        references(first: 8) { nodes { ... on MediaImage { image { url altText width height } } } }
      }
      longevityScore: metafield(namespace: "custom", key: "longevity_score") { value }
      projectionScore: metafield(namespace: "custom", key: "projection_score") { value }
      intensityScore: metafield(namespace: "custom", key: "intensity_score") { value }
      faqs: metafield(namespace: "custom", key: "faqs") {
        references(first: 12) { nodes { ... on Metaobject { fields { key value } } } }
      }
      reviews: metafield(namespace: "custom", key: "reviews") {
        references(first: 50) {
          nodes {
            ... on Metaobject {
              fields {
                key
                value
                reference {
                  ... on MediaImage { image { url altText } }
                  ... on Video { sources { url mimeType } previewImage { url } }
                }
              }
            }
          }
        }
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
  return String(raw).split(/[\n,;|]+/).map((s) => s.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean);
};

const fieldsOf = (node) => Object.fromEntries((node?.fields || []).map((f) => [f.key, f.value]));
const score = (m) => {
  const n = parseInt(m?.value, 10);
  return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : null;
};
const price = (p) => (p?.amount != null ? parseFloat(p.amount) : null);

// "Title: text" per line -> [{ title, text }]  (a line without a colon becomes text only)
export function parseTitleText(text = '') {
  return String(text).split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const i = l.indexOf(':');
    return i > 0 && i < 60 ? { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() } : { title: '', text: l };
  }).filter((r) => r.text || r.title);
}

// A Shopify video file -> { src, type, poster, title }
export function parseVideo(v) {
  const src = v?.sources?.find((x) => /mp4/i.test(x.mimeType)) || v?.sources?.[0];
  return src?.url ? { src: src.url, type: src.mimeType || 'video/mp4', poster: v.previewImage?.url || null, title: (v.alt || '').trim() } : null;
}

// One review entry (a `customer_review` metaobject) -> a clean review. `f` = { key: { value, reference } }
export function reviewFromFields(f) {
  const vid = f.video?.reference;
  const mp4 = vid?.sources?.find((x) => /mp4/i.test(x.mimeType)) || vid?.sources?.[0];
  return {
    name: (f.reviewer_name?.value || 'Customer').trim(),
    rating: Math.min(5, Math.max(1, parseInt(f.rating?.value, 10) || 0)),
    title: (f.title?.value || '').trim(),
    body: (f.body?.value || '').trim(),
    date: f.review_date?.value || '',
    verified: String(f.verified?.value).toLowerCase() === 'true',
    photo: f.photo?.reference?.image?.url || null,
    video: mp4?.url ? { url: mp4.url, type: mp4.mimeType || 'video/mp4', poster: vid?.previewImage?.url || null } : null,
  };
}

export const keepReview = (r) => r.rating >= 1 && (r.body || r.title || r.photo || r.video);

// newest first, no duplicates
export function mergeReviews(...lists) {
  const seen = new Set();
  return lists.flat().filter((r) => {
    const k = `${r.name}|${r.date}|${r.body}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function buildRating(reviews) {
  if (!reviews.length) return null;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: reviews.filter((r) => r.rating === s).length }));
  return { avg: reviews.reduce((t, r) => t + r.rating, 0) / reviews.length, count: reviews.length, dist };
}

// Rating written by a review app: reviews.rating = {"value":"4.5","scale_max":"5.0"}, reviews.rating_count = 120
export function appRatingFrom(p) {
  try {
    const r = JSON.parse(p.appRating?.value || 'null');
    const count = parseInt(p.appRatingCount?.value, 10);
    const max = parseFloat(r?.scale_max) || 5;
    const avg = (parseFloat(r?.value) / max) * 5;
    return Number.isFinite(avg) && count > 0 ? { avg, count, dist: null } : null;
  } catch (e) { return null; }
}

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

  // Reviews: `customer_review` metaobjects listed on the product (more come from the store-wide list in the page)
  const reviews = mergeReviews(
    (p.reviews?.references?.nodes || [])
      .map((node) => reviewFromFields(Object.fromEntries((node.fields || []).map((x) => [x.key, x]))))
      .filter(keepReview)
  );
  const rating = buildRating(reviews) || appRatingFrom(p);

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
    vendor: p.vendor || '',
    seasons: toList(p.seasons),
    occasions: toList(p.occasions),
    seasonNote: p.seasonNote?.value || '',
    whyChoose: parseTitleText(p.whyChooseUs?.value),
    aboutProducts: parseTitleText(p.aboutProducts?.value),
    reels: (p.reels?.references?.nodes || []).map(parseVideo).filter(Boolean),
    cornerVideo: parseVideo(p.cornerVideo?.reference),
    // per-product "what makes us better" image (beats the store-wide one)
    comparison: (() => {
      const pick = (m) => { const i = m?.reference?.image; return i?.url ? { url: i.url, alt: i.altText || '', width: i.width || 1600, height: i.height || 900 } : null; };
      const image = pick(p.comparisonImage), mobile = pick(p.comparisonImageMobile);
      return image || mobile ? { image, mobile } : null;
    })(),
    // per-product offers (list of discount_offer entries); empty = show the store-wide offers
    offers: (p.offers?.references?.nodes || []).map((node) => {
      const f = Object.fromEntries((node.fields || []).map((x) => [x.key, x.value]));
      return { code: (f.code || '').trim(), description: (f.description || '').trim(), title: (f.title || '').trim() };
    }).filter((o) => o.code),
    infographics: (p.infographics?.references?.nodes || [])
      .filter((n) => n?.image?.url)
      .map((n) => ({ url: n.image.url, alt: n.image.altText || p.title, width: n.image.width || 800, height: n.image.height || 1000 })),
    // "Label: value" lines -> rows
    additionalInfo: String(p.additionalInfo?.value || '').split('\n')
      .map((l) => l.trim()).filter(Boolean)
      .map((l) => { const i = l.indexOf(':'); return i > 0 ? { label: l.slice(0, i).trim(), value: l.slice(i + 1).trim() } : { label: '', value: l }; })
      .filter((r) => r.value),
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
