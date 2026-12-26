import { shopifyFetch, getDiscountOffers } from '../../../lib/shopify';
import { getFragranceNotes, getComparisonContent, getProductPageContent, getBrandReels } from '../../../lib/brandData';
import { resolveContent, resolveReels, resolveCorner } from '../../../lib/pageContent';
import { buildNoteTiers } from '../../../lib/notes';
import ProductView from '../../../components/ProductView';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import JsonLd from '../../../components/JsonLd';
import FaqSection from '../../../components/FaqSection';
import { productFaqs } from '../../../lib/faq';
import { productSchema, breadcrumbSchema } from '../../../lib/schema';
import { buildMetadata, truncate } from '../../../lib/seo';
import { PRODUCT_QUERY, RECOMMENDATIONS_QUERY, parseProduct, parseRecommendations, mergeReviews, buildRating } from '../../../lib/productData';
import { normalizeAliases } from '../../../lib/metafieldKeys';
import { getProductReviews } from '../../../lib/reviews';

// One Shopify call per request, shared by generateMetadata and the page
const getProduct = cache(async (handle) => {
  const { body } = await shopifyFetch({ query: PRODUCT_QUERY, variables: { handle } });
  return normalizeAliases(body?.data?.product || null);
});

const getRecommendations = cache(async (id) => {
  const { body } = await shopifyFetch({ query: RECOMMENDATIONS_QUERY, variables: { id }, revalidate: 300 });
  return parseRecommendations(body?.data?.productRecommendations);
});

export async function generateMetadata({ params }) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return { title: 'Product not found', robots: { index: false, follow: false } };

  const hasType = /\b(oil|attar)\b/i.test(product.title);
  const title = product.seo?.title || (hasType ? product.title : `${product.title} Perfume Oil`);
  const description =
    product.seo?.description ||
    product.description ||
    product.shortSubtitle?.value ||
    `${product.title}, an alcohol-free perfume oil from SIMPBLISS.`;
  const img = product.images?.edges?.[0]?.node;

  return buildMetadata({
    title,
    description: truncate(description),
    path: `/products/${handle}`,
    image: img ? { url: img.url, alt: img.altText || product.title } : undefined,
  });
}

export default async function ProductPage({ params }) {
  const { handle } = await params;
  const product = await getProduct(handle);
  if (!product) return notFound();

  const data = parseProduct(product);
  const [globalOffers, recommendations, noteLibrary, shared, pageContent, brandReels, storeReviews] = await Promise.all([
    getDiscountOffers(),
    getRecommendations(product.id),
    getFragranceNotes(),
    getComparisonContent(),
    getProductPageContent(),
    getBrandReels(),
    getProductReviews(product.id),
  ]);

  // Reviews: the ones listed on the product + every store-wide `product_review` that points to this product
  data.reviews = mergeReviews(data.reviews, storeReviews);
  data.rating = buildRating(data.reviews) || data.rating;

  // Notes: the product's own note text, matched with the note library for images
  const noteTiers = buildNoteTiers(data.notes, noteLibrary);
  // Offers: this product's own list if set, otherwise every store-wide offer
  const offers = data.offers.length ? data.offers : globalOffers;
  // "What makes us better": product image > store-wide image > table rows (Shopify) > built-in table
  const productImg = data.comparison;
  const compare = {
    image: productImg?.image || shared.banner?.image || null,
    mobile: productImg?.mobile || shared.banner?.mobile || null,
    title: shared.banner?.title || '',
    rows: shared.rows,
  };

  // Product-specific FAQs from Shopify first, then the generated ones (no duplicates)
  const seen = new Set();
  const faqs = [...data.faqs, ...productFaqs(product)].filter((f) => {
    const k = f.q.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  return (
    <>
      <JsonLd
        data={[
          productSchema(product, handle, { rating: data.rating, reviews: data.reviews }),
          breadcrumbSchema([
            { name: 'All essences', path: '/collections/all' },
            { name: product.title, path: `/products/${handle}` },
          ]),
        ]}
      />
      <ProductView data={data} offers={offers} recommendations={recommendations} noteTiers={noteTiers} compare={compare} content={resolveContent(data, pageContent)} reels={resolveReels(data, brandReels)} corner={resolveCorner(data, brandReels)} faq={<FaqSection faqs={faqs} />} />
    </>
  );
}
