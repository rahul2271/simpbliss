import PageShell from '../../components/PageShell';
import { getShopPolicies } from '../../lib/shopify';
import JsonLd from '../../components/JsonLd';
import FaqSection from '../../components/FaqSection';
import { SHIPPING } from '../../lib/faq';
import { webPageSchema, breadcrumbSchema } from '../../lib/schema';
import { buildMetadata } from '../../lib/seo';
import { FALLBACK_POLICIES } from '../../lib/policies';

const DESC = 'Delivery, shipping charges, returns and refunds for SIMPBLISS orders.';

export const metadata = buildMetadata({ title: 'Shipping and Returns', description: DESC, path: '/shipping' });

// Always read the live policy text from Shopify
export const dynamic = 'force-dynamic';

function Block({ title, html }) {
  return (
    <section className="mb-16 md:mb-24">
      <h2 className="font-serif text-4xl md:text-5xl text-[#15091C] mb-8 tracking-tight">{title}</h2>
      <div className="policy-prose" dangerouslySetInnerHTML={{ __html: html }} />
    </section>
  );
}

export default async function ShippingPage() {
  const shop = await getShopPolicies();
  const shipping = shop.shippingPolicy?.body || FALLBACK_POLICIES['shipping-policy'].body;
  const refund = shop.refundPolicy?.body || FALLBACK_POLICIES['refund-policy'].body;

  return (
    <>
    <JsonLd data={[
      webPageSchema({ type: 'WebPage', name: 'Shipping and Returns', description: DESC, path: '/shipping' }),
      breadcrumbSchema([{ name: 'Shipping and returns', path: '/shipping' }]),
    ]} />
    <PageShell title="Shipping and returns" intro="Orders above ₹1000 ship free.">
      {shipping && <Block title="Shipping" html={shipping} />}
      {refund && <Block title="Returns and refunds" html={refund} />}

    </PageShell>
    <FaqSection faqs={SHIPPING} />
    </>
  );
}
