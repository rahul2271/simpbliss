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

---

## 11. Product page (naya layout, tumhare hand-drawn outline jaisa)

### Page ka order
**Left:** product images, uske neeche infographic images.
**Right (buy box):** Title, tagline, rating (stars), price, size chips, **check delivery date**,
**Add to cart** + quantity (- 1 +), **Buy now**, offers, phir tabs: **Product info, Notes information,
How to use, Additional information, About our products**.
**Neeche:** "What makes us different" banner, FAQ, Reviews (videos, images, text), You may also like.

Phone par infographic images buy box ke **baad** aati hain (taki price/button pehle dikhe).
Page me ab Architecture timeline aur Ritual sections nahi hain (unki jagah Notes aur How to use tabs hain).

### Ek jagah saari fields (jo is page par use hoti hain)

**Product metafields** (Settings → Custom data → Products → Add definition, **Storefront ON**):

| Kya dikhta hai | Namespace.key | Type |
|---|---|---|
| Tagline | `custom.short_subtitle` | Single line text (pehle se hai) |
| Top / Heart / Base notes | `custom.top_notes`, `custom.heart_notes`, `custom.base_notes` | Single line text (pehle se hain) |
| How to use | `custom.how_to_use` | Multi-line text, ek line = ek step (pehle se hai) |
| Key benefits / features | `custom.key_benefits`, `custom.key_features` | Multi-line text (pehle se hain) |
| Ingredients | `custom.ingredients` | Multi-line text (pehle se hai) |
| Full ingredients | `custom.full_ingredients` | Multi-line text |
| Badges (icon ke saath) | `custom.badges` | List of single line text |
| Helps with | `custom.helps_with` | List of single line text |
| Works best for | `custom.works_best_for` | Single line text |
| Longevity / Projection / Intensity | `custom.longevity_score`, `custom.projection_score`, `custom.intensity_score` | Integer (1 se 10) |
| **Infographics (left side)** | `custom.infographics` | **List of files (images)** |
| **Additional information** | `custom.additional_info` | **Multi-line text** |
| FAQs | `custom.faqs` | List of metaobject refs, `product_faq` |
| Reviews | `custom.reviews` | List of metaobject refs, `product_review` |
| Bundle (optional) | `custom.bundle_products` | List of product references |

Bold wali do fields **nayi** hain.

### Nayi field 1: `custom.infographics` (left side ki infographic)
1. Settings → Custom data → Products → **Add definition**
2. Name: `Infographics`, namespace and key: `custom.infographics`
3. Type: **File**, phir **"List of files"** select karo, accepted types: **Images**
4. **Storefront access: ON**, Save
5. Product → Metafields → Infographics me images upload karo (jis order me daloge usi order me dikhengi)
6. Size: width 800 ya 1000 px, height jitni chahiye (lambi vertical bhi chalegi). PNG/WebP/JPG, har ek 300 KB ke aas-paas.

### Nayi field 2: `custom.additional_info` (Additional information tab)
1. Add definition, key `custom.additional_info`, type **Multi-line text**, Storefront ON
2. Product me **har line me "Label: value"** likho, jaise:
```
Volume: 12 ml
Concentration: Pure perfume oil
Base: Sandalwood oil
Shelf life: 36 months
Country of origin: India
```
Site apne aap **Size, Brand (vendor) aur SKU** bhi jod deti hai, wo likhne ki zaroorat nahi.

### Reviews me photo aur video (`product_review` metaobject me 2 nayi fields)
Settings → Custom data → Metaobjects → `product_review` → **Add field**:

| Field name | Key | Type |
|---|---|---|
| Photo | `photo` | File (accepted: Images) |
| Video | `video` | File (accepted: **Video**) |

Phir review entry me photo ya video upload karo. Dono optional hain. Dikhega kaise:
- Video wale reviews upar **vertical "short video" cards** me aate hain, tap par full-screen player khulta hai (play, pause, next/previous).
- Sirf photo wale reviews bhi usi strip me aate hain (tap par bada photo).
- Text reviews neeche grid me, "Watch video" / "View photo" link ke saath.
- Video **vertical (9:16), chhota (10 se 30 second)** aur mp4 rakho taki jaldi chale.
- Rating (stars) aur reviews section **tab dikhte hain jab kam se kam ek review ho**. Asli customer reviews hi daalo.

### Variants (size options)
Product → **Variants** → "Add options like size or color":
1. Option name: `Size` (ye naam chip ke upar dikhta hai)
2. Values: `12ml`, `30ml` (jitne chahiye)
3. Har variant me **Price**, **Compare-at price** (MRP; tabhi "% off" aur cut price dikhta hai), **SKU**, **inventory**
4. Variant ko apni **image** assign karo: size choose karne par gallery wahi photo dikhayegi
5. Sirf ek size hai to variants mat banao ("Default Title" chalega), size chips dikhenge hi nahi

### Jo Shopify me nahi, code me hai (sab products par same)
`lib/brandContent.js` me edit karo:
- **What makes us different** banner (6 points)
- **About our products** tab (attar, perfume oil, alcohol-free)
- **How to use** ka default text (jab product me `how_to_use` khaali ho)
- Trust strip (free shipping / delivery / returns)
- **Delivery estimate:** `DELIVERY = { minDays: 5, maxDays: 7 }`

Icons `public/icons/` me chhote PNG hain (128x128, gold). Kisi icon ko badalna ho to usi naam se nayi PNG daal do.

### Buy now aur delivery checker
- **Buy now** ek naya sirf-us-product ka cart bana ke seedha Shopify checkout kholta hai. Tumhara normal cart aur uski items waise ki waisi rehti hain.
- **Check delivery date** pincode (6 digit) check karke aaj se 5 se 7 din ki estimate date dikhata hai.
  Ye sirf **estimate** hai, serviceability check nahi (uske liye courier API chahiye). Pincode browser me yaad rakhta hai.
- **Dhyan:** Shipping policy me "4-9 days" likha hai aur FAQ/product schema me bhi. Ya to `DELIVERY` ko 4 aur 9 kar do, ya policy aur FAQ ko 5-7 me badlo. Dono jagah alag likha hona customers ko confuse karta hai.

### Kuch dikh nahi raha?
| Problem | Fix |
|---|---|
| Infographic nahi dikh rahi | `custom.infographics` type "List of files (images)" hai? Storefront ON? Product me upload ki? |
| Additional information tab me kuch nahi | Har line `Label: value` format me hai (colon zaroori) |
| Review video nahi chal raha | `video` field ka accepted type Video hai? File upload complete hui? Metaobject Storefront ON? |
| Rating/Reviews section gayab | Abhi tak koi `product_review` entry product se link nahi |
| Notes tab gayab | Notes ya scores (longevity etc.) me se kuch bhi bhara nahi |

---

## 12. Dedicated Notes section, "What makes us better" section, aur Offers (product page)

### A) Notes ka alag section (har product ke hisaab se dynamic)

Page par **"Fragrance notes"** ka alag section hai (accordion ke alawa). Top, Heart, Base teen layers, **sirf text me**.
Kisi note par tap karo to uska naam aur description bada dikhta hai. Ye har product ke apne notes se banta hai.

**Kaam kaise karta hai:** product ke `custom.top_notes`, `custom.heart_notes`, `custom.base_notes` (jo pehle se
bhare hain) me comma se notes likho: `Orchid, Pink Pepper, Bergamot`. Site har note ko **Note library** se
naam ke hisaab se match karti hai aur uska chhota description laga deti hai. Match nahi mila to
sirf naam dikhta hai, kuch break nahi hota. ("Rose" aur "Roses" same maane jate hain.)

**Note library banao (ek baar, sab products ke liye):**
Settings → Custom data → Metaobjects → Add definition, type exactly **`fragrance_note`**, **Storefront ON**:

| Field name | Key | Type |
|---|---|---|
| Name | `name` | Single line text (jaise `Rose`, `Oud`, `Vanilla`) |
| Description | `description` | Single line text (jaise "Damask petals from Kannauj") |

Phir har note ki ek entry banao (Rose, Oud, Vanilla, Bergamot...). Ek baar bana diya to jis bhi product me
wo naam likha hoga, uska description apne aap aa jayega. **Notes ab sirf text me dikhte hain, image field ki zaroorat nahi** (section 13 dekho).
"How it wears" meters (longevity/projection/intensity) bhi isi section me aate hain.

### B) "What makes us better than others" section

Teen tareeke, **upar wala jeetata hai**:

1. **Is product ki apni image:** product metafields `custom.comparison_image` (desktop) aur
   `custom.comparison_image_mobile` (phone, optional). Type: **File (image)**, Storefront ON.
2. **Poori site ki image (ISAK jaisi, ek baar upload):** metaobject type **`comparison_banner`** (sirf **ek** entry),
   Storefront ON:

| Field name | Key | Type |
|---|---|---|
| Title | `title` | Single line text (optional, screen reader ke liye) |
| Image | `image` | File (image), desktop, jaise 1600x900 |
| Mobile image | `image_mobile` | File (image), phone, jaise 900x1400 (optional) |

   Sirf ek image doge to wahi dono screens par dikhegi. Phone par alag vertical image dene se bahut
   behtar dikhta hai (ISAK ki tarah tall).
3. **Image nahi hai to table:** "SIMPBLISS vs Typical alcohol-based sprays", 6 rows (check/cross ke saath),
   aur uske upar icon wala "What makes us different" banner.
   - Rows Shopify se badalni hon: metaobject **`comparison_row`**, Storefront ON, fields:
     `feature` (single line, beech wala label), `ours` (single line), `others` (single line), `sort` (integer, order).
   - Ya code me: `lib/brandContent.js` ka `COMPARISON`.

**Image banate waqt (Canva ya Photoshop):** left me tumhara brand (✓ list), beech me key points, right me
"other brands" (✗ list). Phone ke liye alag tall version banao. Text bada rakho taki phone par padha jaye.

> **Dhyan (legal):** comparison me kisi competitor ka **naam mat likho** aur sirf wahi claims likho jo tum
> prove kar sako. "Doosre brands me phthalates hote hain" jaisi baat jab tak sach aur saabit na ho, mat likho
> (misleading comparative advertising ho sakta hai). Default table me maine sirf category ka general fark
> likha hai ("alcohol-based sprays" vs tumhare oils). Padh ke apne product ke hisaab se confirm kar lena.

### C) Offers section

Product page par **Offers** ab hamesha dikhta hai (pehle tab dikhta tha jab offers set ho):
- **Free shipping above ₹1000** wala card hamesha (isme code nahi lagta).
- Tumhare discount offers cards ki tarah. **Card par tap karo to select** hota hai (code copy bhi hota hai).
- **Select kiya hua code apne aap lagta hai:** "Add to cart" par cart me, "Buy now" par seedha checkout me.
  Code galat ya cart ke liye valid nahi hua to message dikhta hai.

**Offers banane ke steps:**
1. Shopify Admin → Discounts → Create discount code (conditions wahin set hoti hain).
2. Metaobject `discount_offer` me ek entry: `code`, `description` (pehle jaisa) aur **nayi optional field `title`**
   (Single line text, jaise "Flat 10% off"). Settings → Metaobjects → `discount_offer` → Add field → `title`.
3. **Sab products par same offers:** bas entries banao, sab products par dikhengi.
4. **Kisi product par alag offers:** product metafield `custom.offers`, type **List of metaobject references
   → `discount_offer`**, Storefront ON. Product me wahi entries chuno. Jis product me ye bhara hoga, wahan
   sirf wahi offers dikhenge (baaki products par sab).


---

## 13. Notes: sirf text (koi PNG/photo nahi)

Notes ab **sirf text** me dikhte hain: naam, aur (agar ho to) ek line ka description. Koi note ki photo ya PNG nahi.

- **Notes kahan se aate hain:** product ki `custom.top_notes`, `custom.heart_notes`, `custom.base_notes` (comma se alag):
  `Bergamot, Pink Pepper, Orchid`.
- **Description (optional):** pehle Shopify ki `fragrance_note` library se (naam match hone par), nahi to 43 common notes
  ke built-in one-line descriptions (rose, oud, vanilla, musk...), nahi to ek general line ("A heart note in ...").
  Library me ab sirf **`name`** aur **`description`** chahiye, `image` field ki zaroorat nahi (agar bani hai to ignore hoti hai).
- **Description apni likhna:** metaobject `fragrance_note` me entry banao: Name = `Rose`, Description = apna text.
  Built-in text badalna ho to `lib/noteImages.js` ke `NOTES` me line edit karo.
- **Description bilkul nahi chahiye?** `lib/notes.js` me `description: ...` wali line ko `description: ''` kar do.
- Chhote gold icons (Top / Heart / Base ke liye) rehte hain, wo notes ki photo nahi hain, layers ke symbol hain.

## 14. "Notes information" accordion aur header "More" menu

### Notes information (buy box ke accordions me)
Ab accordions ka order: **Product info, Notes information, How to use, Additional information, About our products.**
"Notes information" me Top / Heart / Base teen blocks aate hain, har note ek **text chip** ki tarah.
**Ye poora Shopify se dynamic hai:**
- Notes product ki `custom.top_notes`, `custom.heart_notes`, `custom.base_notes` metafields se aate hain (comma se alag).
- Kisi product me teeno notes khaali hon to ye accordion apne aap chhup jata hai.
- Neeche "Explore the notes" link page ke bade interactive Notes section par le jata hai.

### Header: menu logo se takrata tha
Jab Shopify menu me zyada items hon (7 jaise Home, Shop, Perfumes, New Arrivals, Gifting, Bulk Orders, Blogs),
to screen ki width ke hisaab se jitne items aaram se aa sakte hain utne dikhte hain, **baaki apne aap "More"
dropdown me chale jate hain**. Screen badi ho to sab dikhte hain. Menu ki order/titles Shopify me badlo,
site khud adjust karti hai. (Mega menu / dropdown sirf inline dikhne wale items ke liye hai; "More" ke andar
ke items seedhe link hote hain.)

---

## 15. Blog: headings, tables, share, products, comments

### Headings aur tables kyun same dikhte the (fix ho gaya)
Blog page "prose" classes use karta tha, par uska plugin (`@tailwindcss/typography`) project me install hi nahi tha,
isliye kuch bhi style nahi lagta tha. Ab apni styling hai (`.article-prose` in `app/globals.css`). Kya dikhega:
- **h2** badi serif heading, upar chhoti gold line. **h3** chhoti serif. **h4** chhota gold CAPS label.
- Editor me **h1** use kiya to wo bhi h2 jaisa dikhega (page ka title hi ek akela h1 hai).
- **Tables:** plum header row, borders, ek-ek chhodke halka rang, phone par side me scroll.
- Lists (gold bullets / numbered), quotes, images, YouTube embeds, sab styled.
- Shopify editor ke andar ke inline `style` (font size/color) hata diye jate hain taki design same rahe.
- **"In this article"** list apne aap bani rehti hai agar post me 3+ h2/h3 hain. Reading time bhi dikhta hai.

### Share
Post ke neeche: WhatsApp, Facebook, X, LinkedIn, Email, Copy link, aur phone par "Share" (phone ka apna share sheet).

### Products post ke neeche ("Shop the story")
- **Apne chune hue products:** Article metafield banao: Settings → Custom data → **Articles** → Add definition →
  key `custom.related_products`, type **List of product references**, **Storefront ON**. Phir Content → Blog posts →
  post kholo → Metafields me 3 tak products chuno.
- Kuch nahi chuna to **best selling 3 products** dikhte hain.

### Comments (Shopify me moderate hote hain)
Shopify ka Storefront API se comment post nahi kar sakte, isliye comments metaobject me save hote hain.
Naye comment pehle **Draft** me jate hain, tum approve karte ho tab dikhte hain.

**Ek baar setup:**
1. Settings → Custom data → Metaobjects → Add definition, type exactly **`blog_comment`**.
   Fields: `article` (single line text), `name` (single line text), `comment` (multi-line text), `created` (single line text).
2. Definition ke settings me **Storefront API access ON** aur **"Draft and active status" (Publishing) ON**.
3. **Admin token (comment save karne ke liye):** Settings → Apps and sales channels → Develop apps → Create an app →
   Admin API scopes: **`write_metaobjects`** aur **`read_metaobjects`** → Install → **Admin API access token** copy karo
   (sirf ek baar dikhta hai).
4. `.env.local` me daalo (**`NEXT_PUBLIC_` mat lagana**, ye secret hai):
```
SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_xxxxxxxxxxxxxxxx
SHOPIFY_ADMIN_DOMAIN=tumhara-store.myshopify.com
```
   Vercel par yahi dono Environment Variables me. Server restart / redeploy karo.

**Approve karna:** Content → Metaobjects → Blog comments → comment kholo → Status **Active** → Save.
Delete karna ho to wahin delete. Spam se bachav: hidden field, speed check, ek visitor ke 5 comments per ghanta, 3+ links wale comment reject.
Email store nahi hota (sirf naam aur comment).

---

## 16. Product page: 8 dynamic accordions, reels (videos), Share, WhatsApp

### A) Accordions (isi order me)
Har accordion Shopify ke data se bharta hai. Khaali ho to wo accordion chhup jata hai (sirf **How to use**,
**Why choose us** aur **About our products** hamesha rehte hain, kyunki unka default text hai).

| # | Accordion | Kahan se aata hai | Metafield (Products, namespace `custom`) | Type |
|---|---|---|---|---|
| 1 | **Product info** | Product ka description (editor me likho) + ye fields | `badges`, `helps_with`, `works_best_for`, `key_benefits`, `ingredients`, `full_ingredients` | pehle jaisi (list text / text / multi-line) |
| 2 | **Notes** | Top / Heart / Base | `top_notes`, `heart_notes`, `base_notes` (comma se) | Single line text |
| 3 | **Key features** | bullets, ek line = ek bullet | `key_features` | Multi-line text |
| 4 | **Season & occasion** | chips | `seasons`, `occasions`, `season_occasion_note` | List of single line text, List of single line text, Multi-line text |
| 5 | **How to use** | numbered steps | `how_to_use` | Multi-line text (khaali ho to default steps) |
| 6 | **Additional information** | table | `additional_info` (har line `Label: value`) | Multi-line text |
| 7 | **Why choose us** | icon + title + text | `why_choose_us` (product override) **ya** store-wide entry | Multi-line text |
| 8 | **About our products** | icon + title + text | `about_products` (product override) **ya** store-wide entry | Multi-line text |

**Naye metafields banane hain (Settings → Custom data → Products → Add definition, Storefront ON):**
- `custom.seasons`: **List of single line text** (jaise Winter, Autumn, Monsoon)
- `custom.occasions`: **List of single line text** (jaise Date night, Wedding, Office)
- `custom.season_occasion_note`: **Multi-line text** (optional line, jaise "Best from sunset onwards")
- `custom.why_choose_us`: **Multi-line text** (optional, har product ke liye alag chahiye to)
- `custom.about_products`: **Multi-line text** (optional)

**Why choose us / About our products ka format:** har line `Title: text`, jaise
```
Alcohol-free: No alcohol base, gentler on the skin.
Traditional distillation: Made the slow Deg-Bhapka way.
```
Icon title ke shabd se apne aap lagta hai (alcohol, skin, unisex, hand, botanical...), na mile to chhota gold nishan.

**Sab products par same text (bar-bar bharna nahi):** metaobject type **`product_page_content`**, **sirf ek entry**,
Storefront ON, fields `why_choose_us` (multi-line text) aur `about_products` (multi-line text), same `Title: text` format.
Order: product ka apna metafield, phir ye store-wide entry, phir built-in text (`lib/brandContent.js`).

### B) Reels (har product page par vertical videos, Hyphen jaisa)
Section "Watch & shop": vertical (9:16) cards, har card ke neeche product ka naam, price aur **Add to cart**;
card par tap karo to fullscreen player (play, next/previous, Add to cart).

Do jagah se videos aate hain (pehla jeetata hai):
1. **Is product ke apne reels:** product metafield `custom.reels`, type **File → List of files, accepted type: Video**,
   Storefront ON. Product me Metafields → Reels me mp4 upload karo.
2. **Poore store ke reels (kisi product se bandhe nahi):** metaobject type **`brand_reel`**, Storefront ON, fields:
   `video` (File, Video), `title` (Single line text), `poster` (File, Image, optional). Har reel ki ek entry.
   Ye har us product par dikhte hain jiska apna `reels` khaali hai. Isliye **har product par video aa jati hai**.
- Video: vertical 9:16, 10 se 30 second, mp4, 10 MB ke aas-paas (jaldi chalne ke liye). Poster na ho to video ka pehla frame dikhta hai.
- Dono khaali hon to section nahi dikhta.

### C) Share button
Har product page par title ke bagal me **Share**: WhatsApp, Facebook, X, Email, Copy link, aur phone par "More apps".
Link me tracking parameters nahi jate (saaf product URL).

### D) WhatsApp button (poori site par, neeche right)
Gol hara button, tap karo to WhatsApp chat khulta hai. Product page par message me product ka naam aur link pehle se likha aata hai.
Mobile par product page ke "Add to cart" bar ke upar uthkar baith jata hai.
- Number badalna ho to `.env.local`: `NEXT_PUBLIC_WHATSAPP_NUMBER=919876543210` (country code ke saath, + ya space ke bina). Default: `919210303276`.
- Restart karo (`npm run dev`).

---

## 17. Latest changes: header, corner video, reviews, "How to use" fix

### Header (ISAK jaisa)
Logo **left**, menu uske bagal me, icons right (Account, Search, Cart). Upar ki patti me **< >** arrows se messages badalte hain.
Menu me 3 level rakho (top, column, links) to mega menu khulta hai. Phone par logo beech me aur hamburger menu.

### Product page: dark "Fragrance notes" section hata diya
Notes ab sirf **Notes** accordion me hain (Top / Heart / Base, aur "How it wears" meters).

### Bottom-left corner video (har product ka alag, Hyphen jaisa)
Chhota floating video (muted, loop). Tap karo to full player + Add to cart. X se band hota hai (us session me dobara nahi aata).
Kahan se aata hai (pehla jeetata hai):
1. Product metafield **`custom.corner_video`**: File, **Video**, Storefront ON (har product ke liye alag)
2. Us product ka pehla `custom.reels` video
3. Store-wide `brand_reel` ka pehla video

### Reviews (Shopify se)
Product page par **Customer reviews** hamesha dikhta hai, **Write a review** button ke saath (naam, stars, review).
- **Review kahan se aate hain:** metaobject **`product_review`**. Is definition me **ye field add karo**: `product` (type **Product**, single reference).
  Baaki fields pehle jaisi: `reviewer_name`, `rating` (integer 1-5), `title`, `body`, `review_date` (date), `verified` (true/false), `photo`, `video`.
  Ab har review ki entry me bas **product** chuno, product ke metafield me list banane ki zaroorat nahi. (Purana `custom.reviews` list bhi chalta hai.)
- Definition me **Storefront API access ON** aur **Draft/Active status ON**.
- **Customer ke bheje review:** pehle **Draft** me jate hain. Approve: Content → Metaobjects → Product reviews → entry → Status **Active**.
  Iske liye wahi Admin token chahiye jo comments ke liye hai (`SHOPIFY_ADMIN_ACCESS_TOKEN`, `SHOPIFY_ADMIN_DOMAIN` in `.env.local`).
- **Review app** (Shopify Product Reviews, Judge.me...) lagaya ho to uska star rating (`reviews.rating`, `reviews.rating_count`) bhi dikh jata hai.
- Jab tak ek bhi review nahi, "No reviews yet" dikhta hai (stars nahi).

### "How to use" (ya koi aur field) frontend me nahi aa raha?
1. Browser me kholo: **`http://localhost:3000/debug/metafields?handle=tumhare-product-ka-handle`**
   (production par `ENABLE_DEBUG_PAGES=1` env lagao). Wahan har field ka **found / not found** dikhta hai.
2. **not found** ho to Shopify → Settings → Custom data → Products → us field par click karo:
   - **Namespace and key** dekho. Site `how_to_use`, `how_to_use_`, `howtouse`, `usage`, `how_to_apply` pehchanti hai
     (baaki fields ke bhi kai spellings, `lib/metafieldKeys.js`). Alag naam ho to wahan ek line jod do.
   - **Storefront access ON** hona chahiye (sabse common wajah).
   - Product me value **save** hui ho.
3. Ek line ka how to use ab **number ke bina paragraph** ki tarah dikhta hai; kai lines hon to numbered steps.

### Seasons / occasions
Comma se likho: `Spring, Summer` ya har line alag. Dono chalte hain.

### `.env.local` me kya kya (summary)
```
NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN=...        NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN=...
NEXT_PUBLIC_SITE_URL=https://tumhari-site.com
NEXT_PUBLIC_SHOPIFY_MENU_HANDLE=main-menu   NEXT_PUBLIC_WHATSAPP_NUMBER=919210303276
SHOPIFY_ADMIN_ACCESS_TOKEN=shpat_...        SHOPIFY_ADMIN_DOMAIN=store.myshopify.com   (comments + reviews)
```
