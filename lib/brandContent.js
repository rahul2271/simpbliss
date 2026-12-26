// lib/brandContent.js — content that is the SAME on every product page.
// Edit the text here. Icons are PNGs in /public/icons (swap a file to change an icon).

// "Check delivery date" estimate shown on the product page (calendar days from today).
// NOTE: keep this in line with your Shipping policy text (it currently says 4-9 days).
export const DELIVERY = { minDays: 5, maxDays: 7 };

// Order value (rupees) above which shipping is free. Keep in step with the texts below.
export const FREE_SHIPPING_ABOVE = 1000;

export const TRUST = [
  { icon: 'free-shipping', title: 'Free shipping', text: 'On orders above \u20B91000' },
  { icon: 'delivery', title: `${DELIVERY.minDays}\u2013${DELIVERY.maxDays} days`, text: 'Delivery across India' },
  { icon: 'returns', title: '7-day returns', text: 'Unused, in original pack' },
];

// "What makes us different" banner
export const DIFFERENT = {
  title: 'What makes us different',
  items: [
    { icon: 'alcohol-free', title: 'Alcohol-free', text: 'No alcohol base. The scent stays close to the skin and unfolds with your body warmth.' },
    { icon: 'handcrafted', title: 'Traditional distillation', text: 'Made the slow Deg-Bhapka way, in copper stills, as it has been done for generations.' },
    { icon: 'botanical', title: 'Indian botanicals', text: 'Assam oud, Kannauj rose and Mysore vetiver, sourced from growers across India.' },
    { icon: 'skin-friendly', title: 'Skin-friendly', text: 'IFRA-compliant and formulated to be non-irritating.' },
    { icon: 'unisex', title: 'Unisex', text: 'Choose by mood and occasion, not by label.' },
    { icon: 'long-lasting', title: 'Long-lasting', text: 'Concentrated oils that stay with you from morning to night.' },
  ],
};

// "About our products" tab: general information that applies to all products
export const ABOUT_PRODUCTS = [
  { icon: 'handcrafted', title: 'What is an attar?', text: 'An attar is a traditional concentrated perfume oil, made by distilling botanicals into a base such as sandalwood. It is rich, long-lasting and worn in small amounts.' },
  { icon: 'perfume-oil', title: 'What is a perfume oil?', text: 'A perfume oil is a concentrated fragrance in an oil base instead of alcohol. It sits close to the skin and develops slowly with body heat, so the scent feels personal rather than loud.' },
  { icon: 'alcohol-free', title: 'Why alcohol-free?', text: 'With no alcohol there is no sharp burst on application and it is usually gentler on dry skin. The fragrance stays true and lingers softly.' },
];

// "How to use" tab fallback, used when a product has no how_to_use metafield
export const DEFAULT_HOW_TO_USE = [
  'Swipe the applicator gently across clean, dry pulse points: inner wrists, side of the neck, behind the ears.',
  'Let the oil settle. Do not rub your wrists together, as it bruises the delicate top notes.',
  'Oils need body warmth to bloom, so the scent will reveal new dimensions hour after hour.',
];

// Small captions under the three note levels
export const NOTE_LEVELS = [
  { key: 'top', icon: 'note-top', title: 'Top notes', caption: 'The first impression' },
  { key: 'heart', icon: 'note-heart', title: 'Heart notes', caption: 'The true character' },
  { key: 'base', icon: 'note-base', title: 'Base notes', caption: 'The lasting trail' },
];

// Always-visible info offer on the product page (no code needed)
export const SHIPPING_OFFER = { code: null, title: 'Free shipping', description: 'On every order above \u20B91000', icon: 'free-shipping' };

// "What makes us better" comparison table. Used when no comparison image is uploaded
// in Shopify and no `comparison_row` entries exist.
// Keep these true and fair: compare with a CATEGORY (never name a competitor).
export const COMPARISON = {
  title: 'How we compare',
  oursLabel: 'SIMPBLISS',
  othersLabel: 'Typical alcohol-based sprays',
  rows: [
    { feature: 'Base', ours: 'Oil base, completely alcohol-free', others: 'Alcohol (ethanol) base' },
    { feature: 'On the skin', ours: 'Settles close to the skin and is gentle on dry skin', others: 'Can feel sharp or drying on application' },
    { feature: 'How it unfolds', ours: 'Opens slowly with your body heat, hour after hour', others: 'A bright burst at the spray, then it settles' },
    { feature: 'How it is made', ours: 'Traditional Deg-Bhapka distillation in copper stills', others: 'Usually blended industrially at scale' },
    { feature: 'Safety standards', ours: 'IFRA-compliant and formulated to be non-irritating', others: 'Varies from brand to brand' },
    { feature: 'How you wear it', ours: 'One touch on pulse points is enough', others: 'Usually several sprays' },
  ],
};
