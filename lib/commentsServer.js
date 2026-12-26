// lib/commentsServer.js — validates a new comment and saves it to Shopify as a DRAFT
// `blog_comment` metaobject (you approve it in Shopify Admin). Server only.

const hits = new Map(); // ip -> { count, reset }   (basic per-visitor limit)
const LIMIT = 5;
const WINDOW = 60 * 60 * 1000;

const clean = (s = '') => String(s).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[ \t]+/g, ' ').trim();
export { clean };

// bots: hidden field must be empty, a human needs more than ~2.5s, and a visitor gets 5 posts per hour
export function guard(input, ip, kind = 'comment', now = Date.now()) {
  if (input.website) return { status: 200, body: { ok: true } }; // pretend success, store nothing
  const took = now - Number(input.startedAt || 0);
  if (!Number.isFinite(took) || took < 2500) return { status: 400, body: { ok: false, error: 'Please take a moment and try again.' } };
  const k = `${kind}:${ip}`;
  const h = hits.get(k) && hits.get(k).reset > now ? hits.get(k) : { count: 0, reset: now + WINDOW };
  if (h.count >= LIMIT) return { status: 429, body: { ok: false, error: 'Too many submissions. Please try again later.' } };
  h.count++; hits.set(k, h);
  return null;
}

// Admin token: either a fixed one (older custom apps), or, for apps made in the Shopify
// Dev Dashboard, one requested with the Client ID + Secret. Those expire after 24 hours,
// so we keep it in memory and ask again shortly before that.
let cached = null; // { key, token, expires }
export async function adminToken(domain, env, fetchImpl, now = Date.now()) {
  if (env.SHOPIFY_ADMIN_ACCESS_TOKEN) return env.SHOPIFY_ADMIN_ACCESS_TOKEN;
  const id = env.SHOPIFY_CLIENT_ID;
  const secret = env.SHOPIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  const key = `${domain}:${id}:${secret}`;
  if (cached && cached.key === key && cached.expires > now) return cached.token;
  const res = await fetchImpl(`https://${domain}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: id, client_secret: secret }).toString(),
    cache: 'no-store',
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Admin token request to ${domain} failed (${res.status}). SHOPIFY_ADMIN_DOMAIN must be your-store.myshopify.com. ${text.slice(0, 200)}`);
  const json = JSON.parse(text);
  cached = { key, token: json.access_token, expires: now + (json.expires_in - 300) * 1000 };
  return cached.token;
}

// Saves a metaobject entry as DRAFT (you approve it in Shopify Admin)
export async function saveDraft(type, fields, env = process.env, fetchImpl = fetch) {
  // The Admin API only works on the myshopify.com address, not on the website's own domain
  const domain = [env.SHOPIFY_ADMIN_DOMAIN, env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN]
    .map((d) => String(d || '').trim().replace(/^https?:\/\//, '').replace(/\/+$/, ''))
    .find((d) => d.endsWith('.myshopify.com'));
  const hasAuth = env.SHOPIFY_ADMIN_ACCESS_TOKEN || (env.SHOPIFY_CLIENT_ID && env.SHOPIFY_CLIENT_SECRET);
  if (!domain || !hasAuth) return { status: 503, body: { ok: false, error: 'This is not switched on yet.' } };
  const version = env.SHOPIFY_ADMIN_API_VERSION || '2024-10';
  const query = `
    mutation createEntry($m: MetaobjectCreateInput!) {
      metaobjectCreate(metaobject: $m) { metaobject { id } userErrors { field message code } }
    }`;
  const variables = { m: { type, capabilities: { publishable: { status: 'DRAFT' } }, fields } };
  try {
    const token = await adminToken(domain, env, fetchImpl);
    const res = await fetchImpl(`https://${domain}/admin/api/${version}/graphql.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shopify-Access-Token': token },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    const errs = json?.data?.metaobjectCreate?.userErrors || [];
    if (!res.ok || json?.errors || errs.length) {
      console.error(`Saving ${type} failed:`, JSON.stringify(json?.errors || errs));
      return { status: 502, body: { ok: false, error: 'We could not save this. Please try again later.' } };
    }
    return { status: 200, body: { ok: true } };
  } catch (e) {
    console.error(`Saving ${type} error:`, e);
    return { status: 502, body: { ok: false, error: 'We could not save this. Please try again later.' } };
  }
}

export async function submitComment(input = {}, ip = 'unknown', env = process.env, fetchImpl = fetch) {
  const blocked = guard(input, ip, 'comment');
  if (blocked) return blocked;

  const article = String(input.article || '');
  const name = clean(input.name).slice(0, 60);
  const comment = clean(input.comment).slice(0, 1500);
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/.test(article)) return { status: 400, body: { ok: false, error: 'Invalid article.' } };
  if (name.length < 2) return { status: 400, body: { ok: false, error: 'Please enter your name.' } };
  if (comment.length < 5) return { status: 400, body: { ok: false, error: 'Please write a longer comment.' } };
  if ((comment.match(/https?:\/\//gi) || []).length > 2) return { status: 400, body: { ok: false, error: 'Please remove the links from your comment.' } };

  return saveDraft('blog_comment', [
    { key: 'article', value: article },
    { key: 'name', value: name },
    { key: 'comment', value: comment },
    { key: 'created', value: new Date().toISOString() },
  ], env, fetchImpl);
}
