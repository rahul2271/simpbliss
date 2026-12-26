// lib/links.js — turns Shopify menu URLs into routes that exist in this app.

// Shown only if the Shopify menu is empty or cannot be fetched.
export const FALLBACK_MENU = [
  { id: 'fb-1', title: 'Shop', url: '/collections/all', items: [] },
  { id: 'fb-2', title: 'Scent finder', url: '/scent-finder', items: [] },
  { id: 'fb-3', title: 'Our craft', url: '/about', items: [] },
  { id: 'fb-4', title: 'Journal', url: '/blogs', items: [] },
  { id: 'fb-5', title: 'Contact', url: '/contact', items: [] },
];

// Shopify "Pages" live at /pages/<handle>, but this app has its own routes.
const PAGE_MAP = {
  'about': '/about', 'about-us': '/about', 'our-story': '/about', 'our-craft': '/about',
  'contact': '/contact', 'contact-us': '/contact',
  'faq': '/faq', 'faqs': '/faq',
  'scent-finder': '/scent-finder',
  'bulk-orders': '/bulk-orders', 'bulk-order': '/bulk-orders', 'wholesale': '/bulk-orders',
  'shipping': '/shipping', 'shipping-returns': '/shipping',
};

function isInternalHost(host) {
  const store = (process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN || '').toLowerCase();
  const site = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
  const h = host.toLowerCase().replace(/^www\./, '');
  return h.endsWith('myshopify.com') || h === store.replace(/^www\./, '') || (site && h === site.replace(/^www\./, ''));
}

export function toAppPath(url) {
  if (!url) return '/';
  let path = url;
  try {
    const u = new URL(url);
    if (!isInternalHost(u.hostname)) return url; // genuine external link
    path = u.pathname + u.search + u.hash;
  } catch (e) {
    path = url.startsWith('/') ? url : `/${url}`;
  }
  path = path.replace(/\/+$/, '') || '/';
  const m = path.match(/^\/pages\/([^/?#]+)/);
  if (m && PAGE_MAP[m[1].toLowerCase()]) return PAGE_MAP[m[1].toLowerCase()];
  return path;
}

export const isExternal = (href) => /^https?:\/\//.test(href);
