import { notFound } from 'next/navigation';
import { shopifyFetch } from '../../../lib/shopify';
import { PRODUCT_QUERY } from '../../../lib/productData';
import { TEXT_FIELDS, normalizeAliases } from '../../../lib/metafieldKeys';

// Open  /debug/metafields?handle=your-product-handle  to see exactly what the website receives
// from Shopify for that product, and which field is missing. Off in production unless
// ENABLE_DEBUG_PAGES=1 is set. Never indexed by Google.
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Metafield check', robots: { index: false, follow: false } };

const TYPES = ['product_page_content', 'brand_reel', 'fragrance_note', 'comparison_banner', 'comparison_row', 'discount_offer', 'customer_review', 'blog_comment', 'home_tile', 'mega_menu_feature'];

export default async function DebugMetafields({ searchParams }) {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEBUG_PAGES !== '1') notFound();
  const { handle } = await searchParams;

  let product = null;
  let types = [];
  if (handle) {
    const { body } = await shopifyFetch({ query: PRODUCT_QUERY, variables: { handle } });
    product = normalizeAliases(body?.data?.product || null);
  }
  const q = `query { ${TYPES.map((t) => `${t}: metaobjects(type: "${t}", first: 1) { edges { node { id } } }`).join('\n')} }`;
  const { body: tb } = await shopifyFetch({ query: q });
  types = TYPES.map((t) => ({ type: t, count: tb?.data?.[t]?.edges?.length || 0 }));

  const refs = product ? [
    ['infographics', product.infographics?.references?.nodes?.length || 0],
    ['reels (videos)', product.reels?.references?.nodes?.length || 0],
    ['corner_video', product.cornerVideo?.reference ? 1 : 0],
    ['comparison_image', product.comparisonImage?.reference ? 1 : 0],
    ['offers', product.offers?.references?.nodes?.length || 0],
    ['faqs', product.faqs?.references?.nodes?.length || 0],
    ['reviews (listed on product)', product.reviews?.references?.nodes?.length || 0],
    ['bundle_products', product.bundleProducts?.references?.nodes?.length || 0],
  ] : [];

  const th = 'text-left text-[11px] uppercase tracking-[0.18em] text-neutral-500 py-2 pr-4 border-b border-neutral-300';
  const td = 'py-2 pr-4 align-top text-[13px] border-b border-neutral-200';

  return (
    <main className="min-h-screen bg-white text-neutral-900 pt-[150px] pb-20 px-5 md:px-12 max-w-[1100px] mx-auto">
      <h1 className="text-3xl mb-2">Metafield check</h1>
      <p className="text-[14px] text-neutral-600 mb-6">What your website receives from Shopify. If a field says <b>not found</b>, open Shopify → Settings → Custom data → Products, click that field and check (1) its <b>namespace and key</b> and (2) that <b>Storefront</b> access is switched on. Also make sure the product itself has a value saved.</p>

      <form method="get" className="flex gap-3 mb-10">
        <input name="handle" defaultValue={handle || ''} placeholder="product handle, e.g. simpbliss-classy-perfume-50ml" className="flex-1 border border-neutral-400 px-3 py-2 text-[14px]" />
        <button className="bg-black text-white px-5 text-[12px] uppercase tracking-widest">Check</button>
      </form>

      {handle && !product && <p className="text-red-700 mb-8">No product found for “{handle}”. Check the handle (it is the end of the product URL).</p>}

      {product && (
        <>
          <h2 className="text-xl mb-3">{product.title}</h2>
          <table className="w-full mb-10">
            <thead><tr><th className={th}>Field</th><th className={th}>Status</th><th className={th}>Value (first 110 characters)</th></tr></thead>
            <tbody>
              {Object.entries(TEXT_FIELDS).map(([alias, keys]) => {
                const hit = product.__matched?.[alias];
                const val = hit ? String(product[alias].value).replace(/\s+/g, ' ').slice(0, 110) : '';
                return (
                  <tr key={alias}>
                    <td className={td}><b>{alias}</b><div className="text-neutral-500 text-[11px]">tries: {keys.join(', ')}</div></td>
                    <td className={`${td} ${hit ? 'text-green-700' : 'text-red-700'}`}>{hit ? `found (${hit})` : 'not found'}</td>
                    <td className={td}>{val}</td>
                  </tr>
                );
              })}
              {refs.map(([name, n]) => (
                <tr key={name}>
                  <td className={td}><b>{name}</b></td>
                  <td className={`${td} ${n ? 'text-green-700' : 'text-neutral-500'}`}>{n ? `${n} found` : 'empty'}</td>
                  <td className={td} />
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2 className="text-xl mb-3">Store-wide entries (metaobjects)</h2>
      <table className="w-full">
        <thead><tr><th className={th}>Type</th><th className={th}>Status</th></tr></thead>
        <tbody>
          {types.map((t) => (
            <tr key={t.type}>
              <td className={td}><b>{t.type}</b></td>
              <td className={`${td} ${t.count ? 'text-green-700' : 'text-neutral-500'}`}>{t.count ? 'has entries' : 'none visible (no entries, not Active, or Storefront access off)'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
