// lib/brandData.js — Shopify-managed content that is shared by all products
// (fragrance note library, "what makes us better" image + comparison rows).
import { shopifyFetch } from './shopify';
import { parseTitleText, parseVideo } from './productData';

const fieldMap = (node) => {
  const f = {};
  (node?.fields || []).forEach((x) => { f[x.key] = x; });
  return f;
};

// Loose key so "Rose", "rose " and "ROSES" can be matched to the same note
export const noteKey = (s = '') => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

// Note library: metaobject type `fragrance_note` (name, description). Text only: no images.
export async function getFragranceNotes() {
  const query = `
    query fragranceNotes {
      metaobjects(type: "fragrance_note", first: 100) {
        edges { node { fields { key value } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => {
      const f = fieldMap(node);
      return {
        name: (f.name?.value || '').trim(),
        description: (f.description?.value || '').trim(),
      };
    })
    .filter((n) => n.name);
}

// "What makes us better": metaobjects `comparison_banner` (1 entry, image) and `comparison_row` (table rows)
export async function getComparisonContent() {
  const img = 'reference { ... on MediaImage { image { url altText width height } } }';
  const query = `
    query comparison {
      banner: metaobjects(type: "comparison_banner", first: 1) {
        edges { node { fields { key value ${img} } } }
      }
      rows: metaobjects(type: "comparison_row", first: 20) {
        edges { node { fields { key value } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return { banner: null, rows: [] };

  const b = fieldMap(body?.data?.banner?.edges?.[0]?.node);
  const pick = (x) => (x?.reference?.image?.url ? { url: x.reference.image.url, alt: x.reference.image.altText || '', width: x.reference.image.width || 1600, height: x.reference.image.height || 900 } : null);
  const banner = pick(b.image) || pick(b.image_mobile)
    ? { title: (b.title?.value || '').trim(), image: pick(b.image), mobile: pick(b.image_mobile) }
    : null;

  const rows = (body?.data?.rows?.edges || [])
    .map(({ node }) => {
      const f = fieldMap(node);
      return { feature: (f.feature?.value || '').trim(), ours: (f.ours?.value || '').trim(), others: (f.others?.value || '').trim(), sort: parseInt(f.sort?.value, 10) || 0 };
    })
    .filter((r) => r.feature && (r.ours || r.others))
    .sort((a, b2) => a.sort - b2.sort);

  return { banner, rows };
}

// Store-wide text for the "Why choose us" and "About our products" accordions.
// Metaobject type `product_page_content` (ONE entry): fields `why_choose_us`, `about_products`
// (multi-line text, one "Title: text" per line). A product's own metafield overrides it.
export async function getProductPageContent() {
  const query = `
    query productPageContent {
      metaobjects(type: "product_page_content", first: 1) { edges { node { fields { key value } } } }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return { why: [], about: [] };
  const f = fieldMap(body?.data?.metaobjects?.edges?.[0]?.node);
  return { why: parseTitleText(f.why_choose_us?.value), about: parseTitleText(f.about_products?.value) };
}

// Store-wide reels (short vertical videos) shown on every product that has no reels of its own.
// Metaobject type `brand_reel`: `video` (file, video), `title` (text), `poster` (file, image, optional).
export async function getBrandReels() {
  const query = `
    query brandReels {
      metaobjects(type: "brand_reel", first: 12) {
        edges { node { fields { key value reference {
          ... on Video { alt sources { url mimeType } previewImage { url } }
          ... on MediaImage { image { url } }
        } } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => {
      const f = fieldMap(node);
      const v = parseVideo(f.video?.reference);
      if (!v) return null;
      return { ...v, title: (f.title?.value || v.title || '').trim(), poster: f.poster?.reference?.image?.url || v.poster };
    })
    .filter(Boolean);
}
