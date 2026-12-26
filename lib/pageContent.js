// lib/pageContent.js — decides what each product-page accordion shows.
// Order of preference: this product's metafield > store-wide metaobject > built-in text.
import { DIFFERENT, ABOUT_PRODUCTS } from './brandContent';

export function resolveContent(data, shared = { why: [], about: [] }) {
  const why = data.whyChoose.length ? data.whyChoose
    : shared.why.length ? shared.why
    : DIFFERENT.items.map(({ icon, title, text }) => ({ icon, title, text }));
  const about = data.aboutProducts.length ? data.aboutProducts
    : shared.about.length ? shared.about
    : ABOUT_PRODUCTS.map(({ icon, title, text }) => ({ icon, title, text }));
  return { why, about };
}

// Reels: this product's own videos, otherwise the store-wide ones
export function resolveReels(data, brandReels = []) {
  return data.reels.length ? data.reels : brandReels;
}

// The small video in the bottom-left corner: this product's own `corner_video`, else its first reel,
// else the first store-wide reel. So every product page can have a video.
export function resolveCorner(data, brandReels = []) {
  return data.cornerVideo || data.reels[0] || brandReels[0] || null;
}
