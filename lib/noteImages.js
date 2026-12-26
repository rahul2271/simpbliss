// lib/noteImages.js — built-in ONE-LINE DESCRIPTIONS for common notes (text only, no pictures).
// Used when a note is not in your Shopify note library; a Shopify `fragrance_note`
// description always wins. To add one: add a line to NOTES (+ ALIASES for other spellings).

export const NOTES = {
  'bergamot': 'Bright, sparkling citrus with a gentle floral edge.',
  'lemon': 'Crisp, zesty and instantly fresh.',
  'orange': 'Sweet, sunny citrus with a juicy lift.',
  'mandarin': 'Soft, sweet citrus, rounder than lemon.',
  'grapefruit': 'Tart, juicy and energising.',
  'lime': 'Sharp, green citrus with a cool finish.',
  'rose': 'Velvety petals; romantic, rich and timeless.',
  'jasmine': 'Heady white floral, sweet and sensual.',
  'orchid': 'Smooth, creamy bloom with a velvety depth.',
  'lavender': 'Calming, herbal and softly aromatic.',
  'lily': 'Cool, elegant white petals with a clean sweetness.',
  'tuberose': 'Creamy, opulent white floral with a rich glow.',
  'ylang-ylang': 'Golden tropical bloom; soft, fruity and warm.',
  'neroli': 'Fresh orange blossom, honeyed and delicate.',
  'violet': 'Powdery, soft and gently sweet.',
  'geranium': 'Green-rosy and slightly minty, bright and clean.',
  'peony': 'Light, airy petals with a fresh, pinkish sweetness.',
  'oud': 'Dark, resinous heartwood; smoky, deep and precious.',
  'sandalwood': 'Creamy, smooth and warm; a soft woody base.',
  'cedarwood': 'Dry, clean wood with a pencil-shaving crispness.',
  'vetiver': 'Earthy, smoky roots with a cool green edge.',
  'patchouli': 'Earthy, rich and slightly sweet; deep and grounding.',
  'amber': 'Warm, golden and resinous with a sweet glow.',
  'frankincense': 'Cool, lemony resin with a calm, sacred smoke.',
  'myrrh': 'Warm, bittersweet resin; soft, balsamic and deep.',
  'incense': 'Smoky, spiritual and quietly mysterious.',
  'vanilla': 'Warm, creamy sweetness that comforts and lingers.',
  'tonka-bean': 'Sweet like almond and hay, with a cosy warmth.',
  'coffee': 'Roasted, dark and inviting; bitter-sweet energy.',
  'saffron': 'Rare, leathery spice with a golden, honeyed glow.',
  'cinnamon': 'Warm, sweet spice with a gentle heat.',
  'clove': 'Rich, aromatic spice, warm and slightly sharp.',
  'cardamom': 'Fresh, citrusy spice with a cool, green warmth.',
  'pink-pepper': 'Bright, sparkling spice with a rosy, airy lift.',
  'honey': 'Golden, sweet and slightly animalic; rich and smooth.',
  'musk': 'Soft, skin-like warmth; clean, comforting and close.',
  'white-musk': 'Airy, clean and powdery, like freshly washed linen.',
  'aquatic': 'Cool, fresh and airy, like sea air and spray.',
  'sea-salt': 'Mineral, salty and crisp, the feel of the shore.',
  'leather': 'Smooth, smoky and refined with a dark elegance.',
  'tobacco': 'Warm, sweet and dried-leaf rich, with a honeyed depth.',
  'mint': 'Cool, green and refreshing.',
  'tea': 'Light, clean and softly green; calm and airy.',
};

// other spellings -> slug (keys are lowercase letters/numbers only)
const ALIASES = {
  oudh: 'oud', agarwood: 'oud', aoud: 'oud',
  sandal: 'sandalwood', cedar: 'cedarwood',
  tonka: 'tonka-bean', ylang: 'ylang-ylang', orangeblossom: 'neroli', neroliblossom: 'neroli',
  olibanum: 'frankincense', cardamon: 'cardamom', peppermint: 'mint', spearmint: 'mint',
  blackcoffee: 'coffee', coffeebean: 'coffee', vanillabean: 'vanilla', vanillaorchid: 'vanilla',
  mandarinorange: 'mandarin', bergamotorange: 'bergamot', jasmin: 'jasmine', jasminesambac: 'jasmine',
  damaskrose: 'rose', rosepetals: 'rose', bulgarianrose: 'rose', roses: 'rose', kannaujrose: 'rose',
  marine: 'aquatic', oceanic: 'aquatic', seabreeze: 'aquatic', seawater: 'aquatic', watery: 'aquatic',
  salt: 'sea-salt', whitemusks: 'white-musk', musks: 'musk', ambergris: 'amber', labdanum: 'amber',
  pinkpeppercorn: 'pink-pepper', cinnamonbark: 'cinnamon', cloves: 'clove', saffronthread: 'saffron',
  greentea: 'tea', blacktea: 'tea', lavendar: 'lavender', lilies: 'lily', leathery: 'leather',
};

const key = (s = '') => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const SLUG_BY_KEY = Object.fromEntries(Object.keys(NOTES).map((slug) => [key(slug), slug]));

function slugFor(k) {
  return SLUG_BY_KEY[k] || ALIASES[k] || SLUG_BY_KEY[k.replace(/s$/, '')] || ALIASES[k.replace(/s$/, '')] || null;
}

// "Assam Oud" -> oud, "Orange Blossom" -> neroli, "Rosewood" -> no match (it is a different note)
export function localNote(name = '') {
  const words = String(name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const tries = [key(name)];
  for (let n = Math.min(3, words.length); n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) tries.push(words.slice(i, i + n).join(''));
  }
  for (const t of tries) {
    const slug = slugFor(t);
    if (slug) return { slug, blurb: NOTES[slug] };
  }
  return null;
}
