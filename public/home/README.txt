Apni homepage tile images yahan rakho (.webp ya .png).

Phir lib/homeCollections.js me us tile ke `customImage` me path likho, jaise:
    customImage: '/home/occasion-date-night.webp',
    customLink: '/collections/wedding-edit',     // optional

Ya Shopify se bina code ke: metaobject `home_tile` (SHOPIFY-SETUP.md, section 10).

Suggested file names and sizes (subject ko beech me rakho, edges crop ho sakti hain):

OCCASION (portrait, 4:5 -> 1000 x 1300 px)
    occasion-date-night.webp
    occasion-party-wedding.webp
    occasion-everyday-elegance.webp
    occasion-office-wear.webp

NOTES (landscape, 4:3 -> 1400 x 1050 px; mobile par thoda crop hota hai)
    notes-woody-oud.webp
    notes-aquatic.webp
    notes-floral.webp
    notes-oriental.webp
    notes-musky.webp
    notes-citrusy.webp

STRENGTH (portrait, 4:5 -> 1000 x 1250 px)
    strength-subtle-soft.webp
    strength-moderate.webp
    strength-bold-intense.webp

Tip: 200-400 KB tak compress karo (webp quality ~80). Text ke liye neeche ka hissa halka rakho,
kyunki label aur description image ke neeche-left par aate hain.
