# SIMPBLISS: Shopify setup for the new product page

Product page ke saare extra sections Shopify se aate hain. Koi bhi field khaali ho to wo section
apne aap gayab ho jata hai (kuch break nahi hota), isliye jo chahiye wahi banao.

> **Sabse zaroori rule:** har metafield aur metaobject definition me **Storefront API access = ON**
> hona chahiye. Ye off hoga to site ko data milega hi nahi aur section dikhega nahi.

---

## 1. Product metafields (Admin → Settings → Custom data → Products → Add definition)

Har ek me: **Name** daalo, **Namespace and key** exactly niche wali, **Type** choose karo, aur
**Access → Storefront** tick karo.

| Name | Namespace.key | Type | Example value | Kahan dikhta hai |
|---|---|---|---|---|
| Helps with | `custom.helps_with` | List of single line text | Long-lasting scent / Skin-friendly / Alcohol-free | "Helps with" checklist |
| Works best for | `custom.works_best_for` | Single line text | Evenings, winters, festive occasions | "Works best for" |
| Badges | `custom.badges` | List of single line text | Alcohol-free / IFRA compliant / Unisex | Gold badge chips |
| Full ingredients | `custom.full_ingredients` | Multi-line text | Full ingredient list | "Full ingredients" accordion |
| Longevity score | `custom.longevity_score` | Integer (min 1, max 10) | 8 | "How it wears" |
| Projection score | `custom.projection_score` | Integer (min 1, max 10) | 6 | "How it wears" |
| Intensity score | `custom.intensity_score` | Integer (min 1, max 10) | 9 | "How it wears" |
| FAQs | `custom.faqs` | List of metaobject references → `product_faq` | (section 2) | Page ke neeche FAQ + schema |
| Reviews | `custom.reviews` | List of metaobject references → `product_review` | (section 2) | Reviews + star rating + schema |
| Bundle products | `custom.bundle_products` | List of product references (max 2 use hote hain) | Do related products | "Frequently bought together" |

**Jo pehle se bane hain (ab bhi use hote hain, dobara mat banao):**
`top_notes`, `heart_notes`, `base_notes`, `ingredients`, `short_subtitle`, `key_benefits`,
`key_features`, `how_to_use` (sab `custom.` namespace me).

Bullet wale fields (`key_benefits`, `key_features`, `how_to_use`) me har line ek bullet banti hai.

---

## 2. Metaobjects (Admin → Settings → Custom data → Metaobjects → Add definition)

Teen definitions banao. **Type/handle exactly yahi rakho.** Teeno me **Storefront API access ON**.

### a) `product_faq`  (product-specific sawal-jawab)
| Field name | Key | Type |
|---|---|---|
| Question | `question` | Single line text |
| Answer | `answer` | Multi-line text |

### b) `product_review`  (sirf asli customer reviews)
| Field name | Key | Type |
|---|---|---|
| Reviewer name | `reviewer_name` | Single line text |
| Rating | `rating` | Integer (min 1, max 5) |
| Title | `title` | Single line text |
| Body | `body` | Multi-line text |
| Review date | `review_date` | Date |
| Verified purchase | `verified` | True or false |

### c) `discount_offer`  (cart aur product page par "Available offers")
| Field name | Key | Type |
|---|---|---|
| Code | `code` | Single line text |
| Description | `description` | Single line text |

Entries banane ke baad: Product → Metafields → **FAQs / Reviews** me wahi entries select karo
jo us product ke liye hain. `discount_offer` global hai (kisi product se link nahi karna).

---

## 3. Variants aur price

- **Size options:** Product → Variants me option ka naam (jaise `Size`) aur values (`12ml`, `30ml`).
  Site ye naam khud chip ke upar dikhati hai.
- **Discount % badge aur cut price:** Variant me **Compare-at price** daalo (original/MRP). Price
  usse kam hoga to "% off" badge aur strike-through apne aap aa jata hai.
- **Variant ki photo:** variant ko apni image assign karo, to size choose karne par gallery wahi photo dikhayegi.

---

## 4. Discount codes

1. Admin → **Discounts → Create discount → Discount code**. Conditions (min purchase, product,
   dates) wahin set hoti hain.
2. Customer ko dikhana ho to `discount_offer` metaobject me entry add karo (code + chhota description).
3. Code **public** ho jata hai jab wo offers me dikhta hai. Private/influencer codes yahan mat daalo.

---

## 5. Reviews: dhyan se

- `product_review` me **sirf genuine customer reviews** daalo. Google ke rules ke hisaab se star
  rating schema tabhi theek hai jab reviews asli ho aur page par dikh rahe ho.
- Jab tak ek bhi review entry nahi hai, rating aur reviews section poori tarah hidden rehta hai
  (aur schema me rating bhi nahi jaati).
- "Verified purchase" tabhi `True` karo jab review kisi asli order se aaya ho.
- Agar baad me Judge.me / Loox jaisa app lagao, to uske approved reviews yahan copy kar sakte ho,
  ya bolo to app ke saath direct integration bana dunge.

---

## 6. Ek product ke liye quick checklist

1. Title, description (rich text), 3+ images, variants + compare-at price
2. Notes (`top_notes`, `heart_notes`, `base_notes`)
3. `helps_with`, `works_best_for`, `badges`
4. `longevity_score`, `projection_score`, `intensity_score` (agar dikhana ho)
5. `full_ingredients`, `how_to_use`, `key_benefits`
6. FAQs entries, aur (agar hon to) reviews
7. `bundle_products` me 1-2 complementary products
8. Product **Active** ho, aur Sales channel me Online Store / Headless (Storefront API) selected ho

## 7. Kuch dikh nahi raha? Debug

| Problem | Fix |
|---|---|
| Naya section nahi dikh raha | Definition me **Storefront access** ON hai? Product ke andar value save ki? |
| Metafield key galat | Key bilkul `custom.helps_with` jaisi hi honi chahiye (lowercase, underscore) |
| Reviews/FAQs nahi aa rahe | Metaobject definition ka **type** exactly `product_review` / `product_faq`, aur uska Storefront access ON |
| Offers nahi dikh rahe | Type `discount_offer`, fields keys `code` aur `description`, aur Storefront ON |
| Product page "not found" | Product Active nahi hai ya Storefront channel me available nahi |
| Purani value dikh rahi | Product page har request par fresh data leta hai; offers 5 min tak cache hote hain |

---

## 8. Header mega menu (ISAK jaisa)

### Menu ka structure (Admin → Content → Menus → main-menu)

Header ka menu Shopify ke menu se aata hai. Mega menu ke liye **3 level** banao:

```
Shop                      <- top item (header me dikhta hai)
├─ Popular                <- COLUMN heading
│   ├─ Bestsellers        <- column ke links
│   ├─ For Her
│   └─ All Products
├─ Collections
│   ├─ Signature
│   └─ Royal Awadh
├─ Scent Family
│   ├─ Woody
│   └─ Floral
└─ Shop by Occasion
    └─ Romantic Date Wear
Scent finder              <- bina children = normal link
```

- Top item ke children me **jis child ke andar aur items hon, wo ek column ban jata hai** (max 6 columns).
- Agar top item ke children me koi grandchild hi nahi hai (flat list), to chhota simple dropdown khulta hai.
- Jo child bina grandchildren ke hai (jaise "Gift packs" upar), wo ek alag "Explore" column me jata hai.
- Column heading ka URL optional hai (khaali chhod sakte ho).
- Naya item ya order badalne par site khud update ho jati hai (bas page reload).

### Right side ki promo image

Do tareeke hain:

**A) Automatic:** top item (jaise "Shop") ka link agar kisi **Collection** ya **Product** ka hai
(`/collections/...`), to us collection/product ki image apne aap dikhegi.

**B) Apni marzi ki image (recommended):** metaobject banao.
Settings → Custom data → Metaobjects → Add definition, type exactly **`mega_menu_feature`**,
**Storefront API access ON**:

| Field name | Key | Type |
|---|---|---|
| Menu item | `menu_item` | Single line text (top item ka naam, jaise `Shop`) |
| Image | `image` | File (image) |
| Heading | `heading` | Single line text (image par title) |
| Caption | `caption` | Single line text (optional) |
| Link | `link` | Single line text (jaise `/collections/oud-woody`) |

Har mega menu ke liye ek entry. `menu_item` ka naam menu ke top item se match hona chahiye
(capital/small farq nahi padta). Image/entry nahi hai to panel bina image ke khulega.

### Header menu ka handle
Agar menu ka handle `main-menu` nahi hai to `.env.local` me:
`NEXT_PUBLIC_SHOPIFY_MENU_HANDLE=tumhara-handle`

---

## 9. Homepage: Shop by occasion / notes / strength

Homepage par teen sections hain. Har tile ek **Shopify collection** par click karta hai.

### Collections banao (Admin → Products → Collections → Create collection)

**Recommended handle (pehla wala) rakho.** Handle = collection page me "Search engine listing →
URL and handle". Agar tumhari purani collection pehle se hai (jaise `floral`, `oud-woody`,
`musk-amber`), site use bhi pehchan leti hai, naya banana zaroori nahi.

| Section | Tile | Handle jo banana hai | Purane handles jo bhi chalenge |
|---|---|---|---|
| Occasion | Date Night | `date-night` | romantic-date, romantic-date-wear |
| Occasion | Party / Wedding | `party-wedding` | party-wear-weddings, festive-evening, party-wear |
| Occasion | Everyday Elegance | `everyday-elegance` | day-casual, everyday |
| Occasion | Office Wear | `office-wear` | office |
| Notes | Woody / Oud | `woody-oud` | oud-woody, woody, oud |
| Notes | Aquatic | `aquatic` | |
| Notes | Floral | `floral` | floral-botanical |
| Notes | Oriental | `oriental` | gourmand-oriental, oriental-gourmand |
| Notes | Musky | `musky` | musk-amber, musk |
| Notes | Citrusy | `citrusy` | citrus |
| Strength | Subtle / Soft | `subtle-soft` | subtle, soft, light |
| Strength | Moderate | `moderate` | medium |
| Strength | Bold / Intense | `bold-intense` | bold, intense |

### Sabse aasan tareeka: Smart collections + product tags

1. Har product me tags daalo (Products → product → Tags), jaise `occasion-date-night`,
   `note-floral`, `strength-bold`. Ek product me kai tags ho sakte hain (ek perfume Date Night
   bhi ho sakta hai aur Floral bhi).
2. Collection banate waqt **Automated** choose karo, condition: **Product tag is equal to** `occasion-date-night`.
3. Collection ki **image** upload karo (tile par wahi dikhegi).
4. **Sales channels:** collection Online Store ya Headless/Storefront channel me **published** ho.

### Tile kab "Coming soon" dikhta hai?
Jab tak us handle ki collection **exist nahi karti ya usme koi product nahi hai**, tile "Coming soon"
dikhata hai aur click nahi hota (dead link nahi banta). Collection me product aate hi apne aap
clickable ho jata hai.

### Images
- **Occasion** tiles: collection ki image, nahi hai to site ki purani photos.
- **Notes** tiles: collection ki image, nahi to rang ka gradient (Woody aur Floral ke liye
  site ki existing photos bhi use hoti hain).
- **Strength** tiles me image nahi hoti (3-bar meter dikhta hai).

---

## 10. Homepage tiles: apni image aur apna link (occasion / notes / strength)

Har tile ki image aur link badal sakte ho. **Teen level** hain, upar wala jeetata hai:

1. **Shopify metaobject `home_tile`** (bina code ke, recommended)
2. **Code me** `customImage` / `customLink` (`lib/homeCollections.js`)
3. Collection ki apni image aur link (automatic), phir site ki default image

### Tareeka A: Shopify se (bina code)

1. Settings → Custom data → Metaobjects → Add definition, type exactly **`home_tile`**,
   **Storefront API access ON**:

| Field name | Key | Type | Zaroori? |
|---|---|---|---|
| Group | `group` | Single line text: `occasions`, `notes` ya `strength` | Haan |
| Tile | `tile` | Single line text: tile ka naam | Haan |
| Image | `image` | File (image: webp/png/jpg) | Image badalni ho to |
| Link | `link` | Single line text | Link badalna ho to |
| Label | `label` | Single line text | Title badalna ho to |
| Description | `description` | Single line text | Chhota text badalna ho to |

2. Har tile ke liye ek entry banao. **Tile** me ye naam likho (capital/space/`/` ka farq nahi padta,
   "Party / Wedding" aur "party-wedding" same hain):

| Group | Tile values |
|---|---|
| `occasions` | Date Night, Party / Wedding, Everyday Elegance, Office Wear |
| `notes` | Woody / Oud, Aquatic, Floral, Oriental, Musky, Citrusy |
| `strength` | Subtle / Soft, Moderate, Bold / Intense |

3. **Link** me kuch bhi daal sakte ho: `/collections/wedding-edit`, `/products/black-opium`,
   `/scent-finder`, ya poora URL (`https://...`). Shopify ke apne URL (`https://simpbliss.in/...`)
   apne aap site ke andar ke route ban jate hain.
4. Link set hai to tile **collection ke bina bhi clickable** hai (Coming soon nahi dikhta).

Sirf wahi fields bharo jo badalni hain. Khaali field ke liye purana (collection/default) chalta rahega.

### Tareeka B: Code me (images ko project me rakhna)

1. Image `public/home/` me daalo (suggested naam aur size `public/home/README.txt` me hain).
2. `lib/homeCollections.js` me us tile par likho, jaise:

```js
{ key: 'date-night', label: 'Date Night', ..., customImage: '/home/occasion-date-night.webp', customLink: '/collections/valentine-edit', handles: [...] }
```

3. Save karke redeploy.

### Image ke baare me
- **Apni image full colour me dikhti hai.** Sirf collection/default images par notes tiles me halka dark wash lagta hai.
- **Strength tile:** image doge to tile image card ban jata hai (gold meter upar, text neeche).
  Image nahi hai to light card + meter hi rahega.
- Text image ke neeche-left par aata hai, isliye photo ka neeche wala hissa halka rakho.
- Size: occasion 1000x1300, notes 1400x1050, strength 1000x1250. 200-400 KB webp.
