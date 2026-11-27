import { shopifyFetch, getDiscountOffers } from '../../../lib/shopify';
import ProductView from '../../../components/ProductView';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import JsonLd from '../../../components/JsonLd';
import FaqSection from '../../../components/FaqSection';
import { productFaqs } from '../../../lib/faq';
import { productSchema, breadcrumbSchema } from '../../../lib/schema';
import { buildMetadata, truncate } from '../../../lib/seo';
import { PRODUCT_QUERY, RECOMMENDATIONS_QUERY, parseProduct, parseRecommendations } from '../../../lib/productData';

// One Shopify call per request, shared by generateMetadata and the page
const getProduct = cache(async (handle) => {
  const { body } = await shopifyFetch({ query: PRODUCT_QUERY, variables: { handle } });
  return body?.data?.product || null;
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
  const [offers, recommendations] = await Promise.all([getDiscountOffers(), getRecommendations(product.id)]);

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
      <ProductView data={data} offers={offers} recommendations={recommendations} />
      <FaqSection faqs={faqs} />
    </>
  );
}
