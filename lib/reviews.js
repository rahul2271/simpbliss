// lib/reviews.js — store-wide reviews. Every review is a `customer_review` metaobject with a
// `product` field, so you do not have to attach reviews to each product by hand.
import { shopifyFetch } from './shopify';
import { reviewFromFields, keepReview } from './productData';

export async function getProductReviews(productId) {
  const query = `
    query productReviews {
      metaobjects(type: "customer_review", first: 250, sortKey: "updated_at", reverse: true) {
        edges {
          node {
            fields {
              key
              value
              reference {
                ... on Product { id }
                ... on MediaImage { image { url altText } }
                ... on Video { sources { url mimeType } previewImage { url } }
              }
            }
          }
        }
      }
    }`;
  const { body, error, status } = await shopifyFetch({ query, revalidate: 60 });
  if (error || status !== 200) return [];
  return (body?.data?.metaobjects?.edges || [])
    .map(({ node }) => Object.fromEntries((node.fields || []).map((x) => [x.key, x])))
    .filter((f) => f.product?.reference?.id === productId)
    .map(reviewFromFields)
    .filter(keepReview);
}
