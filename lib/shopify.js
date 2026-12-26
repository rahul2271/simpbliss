// lib/shopify.js — Shopify Storefront API helpers (server + client safe)

const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const storefrontAccessToken = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const storefrontVersion = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_VERSION || '2024-04';

export async function shopifyFetch({ query, variables, revalidate = 0 }) {
  const endpoint = `https://${domain}/api/${storefrontVersion}/graphql.json`;

  try {
    const result = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Storefront-Access-Token': storefrontAccessToken,
      },
      body: JSON.stringify({ query, variables }),
      next: { revalidate }, // 0 = always fresh (default). Pass seconds to cache.
    });

    const body = await result.json();

    return {
      status: result.status,
      body,
    };
  } catch (error) {
    console.error('Shopify Fetch Error:', error);
    return { status: 500, error: 'Error receiving data from Shopify' };
  }
}

/* ------------------------------------------------------------------ */
/*  CART (Shopify Cart API) — the cart lives in Shopify, the browser   */
/*  only remembers its id. Survives refresh, gives abandoned-checkout  */
/*  data, and prices always come from Shopify.                         */
/* ------------------------------------------------------------------ */

const CART_FIELDS = `
  id
  checkoutUrl
  totalQuantity
  discountCodes { code applicable }
  discountAllocations { discountedAmount { amount } }
  lines(first: 50) {
    edges {
      node {
        id
        quantity
        discountAllocations { discountedAmount { amount } }
        merchandise {
          ... on ProductVariant {
            id
            title
            availableForSale
            price { amount }
            image { url altText }
            product {
              title
              handle
              featuredImage { url altText }
            }
          }
        }
      }
    }
  }
`;

// Shopify cart -> the flat item shape the UI already uses.
// item.id is the VARIANT id (what Shopify calls merchandiseId).
export function normalizeCart(cart) {
  if (!cart) return null;
  const items = (cart.lines?.edges || []).map(({ node }) => {
    const m = node.merchandise || {};
    return {
      id: m.id,
      lineId: node.id,
      title: m.product?.title || 'Perfume Oil',
      handle: m.product?.handle,
      variantTitle: m.title && m.title !== 'Default Title' ? m.title : '',
      image: m.image?.url || m.product?.featuredImage?.url || null,
      price: parseFloat(m.price?.amount || 0),
      quantity: node.quantity,
      availableForSale: m.availableForSale !== false,
    };
  });
  const sum = (list = []) => list.reduce((t, a) => t + parseFloat(a?.discountedAmount?.amount || 0), 0);
  const discount =
    sum(cart.discountAllocations) +
    (cart.lines?.edges || []).reduce((t, { node }) => t + sum(node.discountAllocations), 0);

  return {
    id: cart.id,
    checkoutUrl: cart.checkoutUrl,
    items,
    discountCodes: cart.discountCodes || [],
    discount, // total saved, in store currency
  };
}

async function cartRequest(query, variables, key) {
  const { status, body, error } = await shopifyFetch({ query, variables });
  if (error || status !== 200) throw new Error(error || `Shopify returned ${status}`);
  if (body?.errors?.length) throw new Error(body.errors[0].message);
  const payload = body?.data?.[key];
  const userErrors = payload?.userErrors;
  if (userErrors?.length) throw new Error(userErrors[0].message);
  return payload?.cart ?? payload;
}

export async function getCart(cartId) {
  const query = `query getCart($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`;
  const { status, body, error } = await shopifyFetch({ query, variables: { id: cartId } });
  if (error || status !== 200) throw new Error(error || `Shopify returned ${status}`);
  return normalizeCart(body?.data?.cart); // null when expired / already checked out
}

export async function cartCreate(lines, discountCodes = []) {
  const query = `
    mutation cartCreate($input: CartInput!) {
      cartCreate(input: $input) { cart { ${CART_FIELDS} } userErrors { field message } }
    }`;
  const input = { lines, ...(discountCodes.length ? { discountCodes } : {}) };
  return normalizeCart(await cartRequest(query, { input }, 'cartCreate'));
}

export async function cartLinesAdd(cartId, lines) {
  const query = `
    mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } userErrors { field message } }
    }`;
  return normalizeCart(await cartRequest(query, { cartId, lines }, 'cartLinesAdd'));
}

export async function cartLinesUpdate(cartId, lines) {
  const query = `
    mutation cartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ${CART_FIELDS} } userErrors { field message } }
    }`;
  return normalizeCart(await cartRequest(query, { cartId, lines }, 'cartLinesUpdate'));
}

export async function cartLinesRemove(cartId, lineIds) {
  const query = `
    mutation cartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ${CART_FIELDS} } userErrors { field message } }
    }`;
  return normalizeCart(await cartRequest(query, { cartId, lineIds }, 'cartLinesRemove'));
}

// Replaces the cart's discount codes with `codes`. Shopify validates them:
// an unknown / ineligible code comes back with applicable: false.
export async function cartDiscountCodesUpdate(cartId, codes) {
  const query = `
    mutation cartDiscountCodesUpdate($cartId: ID!, $discountCodes: [String!]) {
      cartDiscountCodesUpdate(cartId: $cartId, discountCodes: $discountCodes) { cart { ${CART_FIELDS} } userErrors { field message } }
    }`;
  return normalizeCart(await cartRequest(query, { cartId, discountCodes: codes }, 'cartDiscountCodesUpdate'));
}

// The Storefront API cannot list a store's discount codes (by design).
// To show "available offers", create a Metaobject definition in Shopify Admin:
//   Settings > Custom data > Metaobjects > Add definition
//   type: discount_offer   fields: code (single line text), description (single line text)
//   and enable "Storefront API" access. Each entry you add shows up here.
export async function getDiscountOffers() {
  const query = `
    query discountOffers {
      metaobjects(type: "discount_offer", first: 10) {
        edges { node { fields { key value } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => {
      const f = Object.fromEntries((node.fields || []).map((x) => [x.key, x.value]));
      return { code: (f.code || '').trim(), description: (f.description || '').trim(), title: (f.title || '').trim() };
    })
    .filter((o) => o.code);
}

// Kept for backwards compatibility (old checkout flow). The cart drawer now
// uses the checkoutUrl of the persistent cart instead.
export async function createCheckoutUrl(cartItems) {
  try {
    const cart = await cartCreate(cartItems.map((i) => ({ merchandiseId: i.id, quantity: i.quantity })));
    return cart?.checkoutUrl || null;
  } catch (e) {
    console.error('Shopify Cart User Errors:', e);
    return null;
  }
}

// Which Shopify menu drives the header (Admin > Content > Menus > the handle in the URL).
// Override with NEXT_PUBLIC_SHOPIFY_MENU_HANDLE if your menu is not called "main-menu".
export const MENU_HANDLE = process.env.NEXT_PUBLIC_SHOPIFY_MENU_HANDLE || 'main-menu';

// Helper to fetch Shopify menus including nested dropdown items.
// revalidate = seconds the server may cache it (0 = never). The header also
// re-fetches in the browser, so menu edits show up without a redeploy.
export async function getMenu(handle = MENU_HANDLE, revalidate = 60) {
  const query = `
    query getMenu($handle: String!) {
      menu(handle: $handle) {
        id
        title
        items {
          id
          title
          url
          resource {
            ... on Collection { image { url altText } }
            ... on Product { featuredImage { url altText } }
          }
          items {
            id
            title
            url
            items {
              id
              title
              url
            }
          }
        }
      }
    }
  `;

  const { body, error, status } = await shopifyFetch({
    query,
    variables: { handle },
    revalidate,
  });

  if (error || status !== 200) {
    console.error("Error fetching menu:", error);
    return [];
  }

  return body?.data?.menu?.items || [];
}

// Promo image for each mega-menu, managed in Shopify (metaobject: mega_menu_feature).
// See SHOPIFY-SETUP.md. If none exists, the menu item's own collection image is used.
export async function getMegaMenuFeatures() {
  const query = `
    query megaMenuFeatures {
      metaobjects(type: "mega_menu_feature", first: 10) {
        edges { node { fields { key value reference { ... on MediaImage { image { url altText } } } } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 300 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => {
      const f = {};
      (node.fields || []).forEach((x) => { f[x.key] = x; });
      return {
        menuItem: (f.menu_item?.value || '').trim().toLowerCase(),
        image: f.image?.reference?.image?.url || null,
        alt: f.image?.reference?.image?.altText || '',
        heading: (f.heading?.value || '').trim(),
        caption: (f.caption?.value || '').trim(),
        link: (f.link?.value || '').trim(),
      };
    })
    .filter((x) => x.menuItem && x.image);
}

// Live suggestions for the header search overlay
export async function searchPredictive(term) {
  const query = `
    query predictive($q: String!) {
      predictiveSearch(query: $q, limit: 6, types: [PRODUCT, COLLECTION]) {
        products { id title handle featuredImage { url altText } priceRange { minVariantPrice { amount } } }
        collections { id title handle }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, variables: { q: term } });
  if (error || status !== 200) return { products: [], collections: [] };
  const r = body?.data?.predictiveSearch;
  return { products: r?.products || [], collections: r?.collections || [] };
}

/* ------------------------------------------------------------------ */
/*  SHOP POLICIES (edited in Shopify Admin > Settings > Policies)      */
/* ------------------------------------------------------------------ */

const POLICY_KEYS = {
  'privacy-policy': 'privacyPolicy',
  'terms-of-service': 'termsOfService',
  'refund-policy': 'refundPolicy',
  'shipping-policy': 'shippingPolicy',
};

export const POLICY_HANDLES = Object.keys(POLICY_KEYS);

export async function getShopPolicies() {
  const query = `
    query getPolicies {
      shop {
        privacyPolicy { title body handle }
        termsOfService { title body handle }
        refundPolicy { title body handle }
        shippingPolicy { title body handle }
      }
    }
  `;
  const { body, error, status } = await shopifyFetch({ query });
  if (error || status !== 200) return {};
  return body?.data?.shop || {};
}

export async function getShopPolicy(handle) {
  const key = POLICY_KEYS[handle];
  if (!key) return null;
  const shop = await getShopPolicies();
  const policy = shop[key];
  return policy?.body ? policy : null;
}
