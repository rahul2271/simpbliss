import { shopifyFetch } from '../../../../lib/shopify';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import JsonLd from '../../../../components/JsonLd';
import FaqSection from '../../../../components/FaqSection';
import ShareBar from '../../../../components/ShareBar';
import CommentsSection from '../../../../components/CommentsSection';
import CollectionGrid from '../../../../components/CollectionGrid';
import { JOURNAL } from '../../../../lib/faq';
import { articleSchema, breadcrumbSchema } from '../../../../lib/schema';
import { buildMetadata, abs } from '../../../../lib/seo';
import { prepareArticle } from '../../../../lib/articleHtml';
import { getComments, articleKey as makeKey } from '../../../../lib/comments';

const PRODUCT_FIELDS = `
  id title handle
  priceRange { minVariantPrice { amount } }
  images(first: 2) { edges { node { url altText } } }
`;

const ARTICLE_QUERY = `
  query getArticle($blogHandle: String!, $articleHandle: String!) {
    blogByHandle(handle: $blogHandle) {
      title
      articleByHandle(handle: $articleHandle) {
        title
        excerpt
        seo { title description }
        contentHtml
        publishedAt
        image { url altText }
        authorV2 { name }
        related: metafield(namespace: "custom", key: "related_products") {
          references(first: 3) { nodes { ... on Product { ${PRODUCT_FIELDS} } } }
        }
      }
    }
  }
`;

const getArticle = cache(async (blog, articleHandle) => {
  const { body } = await shopifyFetch({
    query: ARTICLE_QUERY,
    variables: { blogHandle: blog, articleHandle },
  });
  const blogData = body?.data?.blogByHandle;
  return { article: blogData?.articleByHandle || null, blogTitle: blogData?.title || 'Journal' };
});

// Products under the story: the ones you picked on the article, otherwise the best sellers
async function getStoryProducts(article) {
  const picked = (article.related?.references?.nodes || []).filter((n) => n?.handle);
  if (picked.length) return picked.map((node) => ({ node }));
  const query = `query storyFallback { products(first: 3, sortKey: BEST_SELLING) { edges { node { ${PRODUCT_FIELDS} } } } }`;
  const { body } = await shopifyFetch({ query, revalidate: 300 });
  return body?.data?.products?.edges || [];
}

export async function generateMetadata({ params }) {
  const { blog, article: articleHandle } = await params;
  const { article } = await getArticle(blog, articleHandle);
  if (!article) return { title: 'Article not found', robots: { index: false, follow: false } };

  return buildMetadata({
    title: article.seo?.title || article.title,
    description: article.seo?.description || article.excerpt || article.title,
    path: `/blogs/${blog}/${articleHandle}`,
    type: 'article',
    image: article.image ? { url: article.image.url, alt: article.image.altText || article.title } : undefined,
  });
}

export default async function ArticlePage({ params }) {
  const { blog, article: articleHandle } = await params;
  const { article, blogTitle } = await getArticle(blog, articleHandle);

  if (!article) notFound(); // real 404 so search engines drop dead URLs

  const path = `/blogs/${blog}/${articleHandle}`;
  const key = makeKey(blog, articleHandle);
  const [products, comments] = await Promise.all([getStoryProducts(article), getComments(key)]);
  const { html, toc, minutes } = prepareArticle(article.contentHtml);

  const date = new Date(article.publishedAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <>
      <JsonLd data={[
        articleSchema({ article, blog, handle: articleHandle, path }),
        breadcrumbSchema([{ name: 'The Journal', path: '/blogs' }, { name: article.title, path }]),
      ]} />
      <div className="bg-[#FCFBFC] min-h-screen text-[#15091C] pt-[130px] md:pt-[170px] pb-16 md:pb-24 selection:bg-[#C8A97E] selection:text-white">
        <div className="max-w-[1000px] mx-auto px-5 md:px-12">

          {/* Breadcrumb */}
          <div className="flex items-center justify-center gap-3 text-[11px] uppercase tracking-[0.34em] text-[#8a6d43] font-medium mb-8">
            <Link href="/blogs" className="hover:text-[#15091C] transition-colors">Chronicles</Link>
            <span aria-hidden="true">/</span>
            <span>{blogTitle}</span>
          </div>

          {/* Title (the only h1 on the page) */}
          <h1 className="text-4xl md:text-6xl lg:text-[5rem] font-serif tracking-tight text-[#15091C] mb-6 leading-[1.08] text-center max-w-4xl mx-auto">
            {article.title}
          </h1>

          {/* Meta */}
          <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-10 md:mb-14">
            <span>{date}</span>
            {article.authorV2?.name && (<><span className="w-1 h-1 rounded-full bg-[#15091C]/30" aria-hidden="true" /><span>By {article.authorV2.name}</span></>)}
            <span className="w-1 h-1 rounded-full bg-[#15091C]/30" aria-hidden="true" />
            <span>{minutes} min read</span>
          </div>

          {/* Featured image */}
          {article.image && (
            <div className="relative aspect-[16/10] md:aspect-[21/9] w-full overflow-hidden bg-[#F4F3F5] mb-12 md:mb-16 shadow-[0_20px_60px_rgba(21,9,28,0.08)]">
              <Image src={article.image.url} alt={article.image.altText || article.title} fill sizes="(max-width: 1000px) 100vw, 1000px" className="object-cover" priority />
            </div>
          )}

          <div className="max-w-[760px] mx-auto">
            {/* In this article (built from the h2 / h3 headings) */}
            {toc.length >= 3 && (
              <nav aria-label="In this article" className="mb-12 border border-[#15091C]/12 bg-white p-6 md:p-8">
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#8a6d43] mb-4">In this article</p>
                <ol className="space-y-2.5">
                  {toc.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-5' : ''}>
                      <a href={`#${h.id}`} className="text-[15px] text-[#15091C]/85 hover:text-[#8a6d43] transition-colors">{h.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <article className="article-prose" dangerouslySetInnerHTML={{ __html: html }} />

            <ShareBar url={abs(path)} title={article.title} />
          </div>
        </div>

        {/* Products under the story */}
        {products.length > 0 && (
          <section aria-labelledby="story-products" className="mt-16 md:mt-24 border-y border-[#15091C]/8 bg-white py-12 md:py-20">
            <div className="max-w-[1300px] mx-auto px-5 md:px-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-8 md:mb-12">
                <h2 id="story-products" className="font-serif text-4xl md:text-6xl leading-[1] tracking-tight">Shop the story</h2>
                <Link href="/collections/all" className="group inline-flex items-center gap-4 text-[11px] uppercase tracking-[0.3em] text-[#15091C]">
                  View all essences <span className="w-8 h-px bg-[#C8A97E] group-hover:w-14 transition-all duration-700" />
                </Link>
              </div>
              <CollectionGrid products={products} />
            </div>
          </section>
        )}

        <div className="max-w-[760px] mx-auto px-5 md:px-12">
          <CommentsSection articleKey={key} comments={comments} />

          <div className="mt-16 pt-10 border-t border-[#15091C]/10 flex justify-center items-center">
            <Link href="/blogs" className="group inline-flex items-center gap-4 text-[11px] uppercase tracking-[0.34em] font-medium text-[#15091C] hover:text-[#8a6d43] transition-colors duration-500">
              <span className="w-8 h-[1px] bg-[#15091C] group-hover:w-12 group-hover:bg-[#8a6d43] transition-all duration-500" />
              <span>Back to all chronicles</span>
            </Link>
          </div>
        </div>
      </div>
      <FaqSection faqs={JOURNAL} />
    </>
  );
}
