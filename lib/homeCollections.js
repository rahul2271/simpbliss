// lib/homeCollections.js — the "Shop by occasion / notes / strength" sections.
//
// Each tile links to a Shopify COLLECTION. `handles` lists the handles to try, in
// order: the first one that exists AND has products is used. The first handle in
// each list is the one to create in Shopify (see SHOPIFY-SETUP.md, section 9).
// A tile whose collection does not exist yet shows "Coming soon" (not a dead link).
//
// CUSTOM IMAGE + LINK (two ways, Shopify wins over code):
//   1) In Shopify: metaobject `home_tile` (see SHOPIFY-SETUP.md, section 10). No code needed.
//   2) Here in code: put your .webp/.png in /public/home/ and fill `customImage`
//      (e.g. '/home/date-night.webp') and/or `customLink` (e.g. '/collections/wedding'
//      or 'https://...') on the tile below.
// Order of preference: Shopify metaobject > customImage/customLink > collection image/link > default.
import { shopifyFetch } from './shopify';
import { toAppPath } from './links';

export const HOME_GROUPS = {
  occasions: [
    { key: 'date-night', label: 'Date Night', desc: 'Warm, intimate and unforgettable.', customImage: '', customLink: '', handles: ['date-night', 'romantic-date', 'romantic-date-wear'], fallbackImage: '/romanticdate.webp' },
    { key: 'party-wedding', label: 'Party / Wedding', desc: 'Rich and festive for long evenings.', customImage: '', customLink: '', handles: ['party-wedding', 'party-wear-weddings', 'festive-evening', 'party-wear'], fallbackImage: '/festiveevening.webp' },
    { key: 'everyday-elegance', label: 'Everyday Elegance', desc: 'Effortless and easy to wear, daily.', customImage: '', customLink: '', handles: ['everyday-elegance', 'day-casual', 'everyday'], fallbackImage: '/daycasual.webp' },
    { key: 'office-wear', label: 'Office Wear', desc: 'Refined and quietly confident.', customImage: '', customLink: '', handles: ['office-wear', 'office'], fallbackImage: '/officewear.webp' },
  ],
  notes: [
    { key: 'woody-oud', label: 'Woody / Oud', desc: 'Smoky, resinous and grounding.', customImage: '/woodyoudd.webp', customLink: '', handles: ['woody-oud', 'oud-woody', 'woody', 'oud'], fallbackImage: '/Assamoud.webp', tint: 'linear-gradient(145deg,#3b2417 0%,#1b0f14 100%)' },
    { key: 'aquatic', label: 'Aquatic', desc: 'Cool, fresh and airy.', customImage: '/aquatic.webp', customLink: '', handles: ['aquatic'], tint: 'linear-gradient(145deg,#12303f 0%,#0b1620 100%)' },
    { key: 'floral', label: 'Floral', desc: 'Rose, jasmine and soft blooms.', customImage: '/floralnotes.webp', customLink: '', handles: ['floral', 'floral-botanical'], fallbackImage: '/Kannaujroses.webp', tint: 'linear-gradient(145deg,#4a1f38 0%,#1c0d1a 100%)' },
    { key: 'oriental', label: 'Oriental', desc: 'Warm, spiced and amber-rich.', customImage: '/oriental.webp', customLink: '', handles: ['oriental', 'gourmand-oriental', 'oriental-gourmand'], tint: 'linear-gradient(145deg,#4d2f14 0%,#1c110c 100%)' },
    { key: 'musky', label: 'Musky', desc: 'Clean, soft and skin-like.', customImage: '/musky.webp', customLink: '', handles: ['musky', 'musk-amber', 'musk'], tint: 'linear-gradient(145deg,#40303f 0%,#18101a 100%)' },
    { key: 'citrusy', label: 'Citrusy', desc: 'Bright, zesty and uplifting.', customImage: '/citrusy.webp', customLink: '', handles: ['citrusy', 'citrus'], tint: 'linear-gradient(145deg,#4a4012 0%,#1a160a 100%)' },
  ],
  strength: [
    { key: 'subtle-soft', label: 'Subtle / Soft', level: 1, desc: 'Close to the skin. A quiet, personal signature.', customImage: '', customLink: '', handles: ['subtle-soft', 'subtle', 'soft', 'light'] },
    { key: 'moderate', label: 'Moderate', level: 2, desc: 'Noticeable without announcing itself. Made for most days.', customImage: '', customLink: '', handles: ['moderate', 'medium'] },
    { key: 'bold-intense', label: 'Bold / Intense', level: 3, desc: 'Deep and unmistakable, for when you want to be remembered.', customImage: '', customLink: '', handles: ['bold-intense', 'bold', 'intense'] },
  ],
};

// Loose match so "Party / Wedding", "party-wedding" and "party wedding" are the same tile
const norm = (v = '') => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');

// Admin-managed overrides: metaobject type `home_tile`
async function getTileOverrides() {
  const query = `
    query homeTiles {
      metaobjects(type: "home_tile", first: 50) {
        edges { node { fields { key value reference { ... on MediaImage { image { url altText } } } } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 120 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || []).map(({ node }) => {
    const f = {};
    (node.fields || []).forEach((x) => { f[x.key] = x; });
    return {
      group: norm(f.group?.value),
      tile: norm(f.tile?.value),
      image: f.image?.reference?.image?.url || null,
      alt: f.image?.reference?.image?.altText || '',
      link: (f.link?.value || '').trim(),
      label: (f.label?.value || '').trim(),
      desc: (f.description?.value || '').trim(),
    };
  }).filter((o) => o.group && o.tile);
}

// One Shopify request for every candidate handle, then pick the first live one per tile
export async function getHomeCollectionGroups() {
  const all = [...new Set(Object.values(HOME_GROUPS).flat().flatMap((t) => t.handles))];
  const alias = (h) => `c_${h.replace(/[^a-z0-9]/gi, '_')}`;
  const query = `query homeCollectionGroups {
    ${all.map((h) => `${alias(h)}: collection(handle: ${JSON.stringify(h)}) { handle title image { url altText } products(first: 1) { edges { node { id } } } }`).join('\n')}
  }`;

  const [{ body }, overrides] = await Promise.all([shopifyFetch({ query, revalidate: 120 }), getTileOverrides()]);
  const data = body?.data || {};

  const resolve = (group, tile) => {
    const col = tile.handles.map((h) => data[alias(h)]).find((c) => c && c.products?.edges?.length > 0);
    const ov = overrides.find((o) => o.group === norm(group) && (o.tile === norm(tile.key) || o.tile === norm(tile.label)));

    const link = ov?.link || tile.customLink || (col ? `/collections/${col.handle}` : null);
    const customImage = ov?.image || tile.customImage || null;

    return {
      key: tile.key,
      label: ov?.label || tile.label,
      desc: ov?.desc || tile.desc,
      level: tile.level,
      tint: tile.tint,
      href: link ? toAppPath(link) : null,
      image: customImage || col?.image?.url || tile.fallbackImage || null,
      imageAlt: (ov?.image && ov.alt) || col?.image?.altText || ov?.label || tile.label,
      customImage: !!customImage, // your own artwork: shown in full colour
    };
  };

  return {
    occasions: HOME_GROUPS.occasions.map((t) => resolve('occasions', t)),
    notes: HOME_GROUPS.notes.map((t) => resolve('notes', t)),
    strength: HOME_GROUPS.strength.map((t) => resolve('strength', t)),
  };
}
