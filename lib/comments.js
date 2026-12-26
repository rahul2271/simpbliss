// lib/comments.js — blog comments, stored in Shopify as `blog_comment` metaobjects.
// READ: approved (Active) entries through the Storefront API.
// WRITE: lib/commentsServer.js (Admin API, server only), saved as Draft until you approve.
import { shopifyFetch } from './shopify';

export const articleKey = (blog, handle) => `${blog}/${handle}`;

export async function getComments(key) {
  const query = `
    query blogComments {
      metaobjects(type: "blog_comment", first: 250, sortKey: "updated_at", reverse: true) {
        edges { node { fields { key value } } }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 60 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => {
      const f = Object.fromEntries((node.fields || []).map((x) => [x.key, x.value]));
      return { article: (f.article || '').trim(), name: (f.name || '').trim(), comment: (f.comment || '').trim(), created: f.created || '' };
    })
    .filter((c) => c.article === key && c.name && c.comment)
    .sort((a, b) => (a.created || '').localeCompare(b.created || ''));
}
