// lib/reviewsServer.js — a customer review is saved to Shopify as a DRAFT `customer_review`
// metaobject. It shows on the site once you set its status to Active. Server only.
import { guard, saveDraft, clean } from './commentsServer';

export async function submitReview(input = {}, ip = 'unknown', env = process.env, fetchImpl = fetch) {
  const blocked = guard(input, ip, 'review');
  if (blocked) return blocked;

  const productId = String(input.productId || '');
  const name = clean(input.name).slice(0, 60);
  const title = clean(input.title).slice(0, 80);
  const body = clean(input.body).slice(0, 1500);
  const rating = parseInt(input.rating, 10);

  if (!/^gid:\/\/shopify\/Product\/\d+$/.test(productId)) return { status: 400, body: { ok: false, error: 'Invalid product.' } };
  if (!(rating >= 1 && rating <= 5)) return { status: 400, body: { ok: false, error: 'Please choose a star rating.' } };
  if (name.length < 2) return { status: 400, body: { ok: false, error: 'Please enter your name.' } };
  if (body.length < 10) return { status: 400, body: { ok: false, error: 'Please write a little more in your review.' } };
  if ((body.match(/https?:\/\//gi) || []).length > 1) return { status: 400, body: { ok: false, error: 'Please remove the links from your review.' } };

  return saveDraft('customer_review', [
    { key: 'product', value: productId },
    { key: 'reviewer_name', value: name },
    { key: 'rating', value: String(rating) },
    ...(title ? [{ key: 'title', value: title }] : []),
    { key: 'body', value: body },
    { key: 'review_date', value: new Date().toISOString().slice(0, 10) },
    { key: 'verified', value: 'false' },
  ], env, fetchImpl);
}
