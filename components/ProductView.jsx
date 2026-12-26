"use client";
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { cartCreate } from '../lib/shopify';
import ShareMenu from './ShareMenu';
import ReviewForm from './ReviewForm';
import ScrollProgress from './ScrollProgress';
import { ease, reveal, stagger, vp } from '../lib/motion';
import { DELIVERY, TRUST, DIFFERENT, ABOUT_PRODUCTS, DEFAULT_HOW_TO_USE, SHIPPING_OFFER, COMPARISON, FREE_SHIPPING_ABOVE } from '../lib/brandContent';

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const money = (n) => `\u20B9${inr.format(Math.round(n))}`;

/* ---------- small pieces ---------- */

// Small gold PNG icons live in /public/icons
function Icon({ name, size = 28, className = '' }) {
  return <Image src={`/icons/${name}.png`} alt="" width={size} height={size} unoptimized aria-hidden="true" className={`shrink-0 ${className}`} />;
}

// Picks an icon for a badge such as "Alcohol free" or "IFRA compliant"
function iconFor(text = '') {
  const s = text.toLowerCase();
  if (/alcohol/.test(s)) return 'alcohol-free';
  if (/ifra|skin|safe|irritat|dermat/.test(s)) return 'skin-friendly';
  if (/unisex/.test(s)) return 'unisex';
  if (/long|last|hour/.test(s)) return 'long-lasting';
  if (/hand|distill|tradition|copper/.test(s)) return 'handcrafted';
  if (/botanic|natural|oud|rose|vetiver|indian/.test(s)) return 'botanical';
  return null;
}

function Stars({ value, size = 14 }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  const row = (color) => (
    <div className="flex gap-[2px]" style={{ color }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15l-5.3 3 1.1-6L1.4 7.8l6-.8L10 1.5z" />
        </svg>
      ))}
    </div>
  );
  return (
    <div className="relative inline-block" role="img" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {row('rgba(21,9,28,0.15)')}
      <div className="absolute inset-0 overflow-hidden" style={{ width: `${pct}%` }}>{row('#C8A97E')}</div>
    </div>
  );
}

function Accordion({ title, open, onToggle, children }) {
  return (
    <div className="border-b border-[#15091C]/10">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-center justify-between gap-6 py-4 md:py-5 text-left group">
        <span className="text-[11px] uppercase tracking-[0.28em] text-[#15091C] group-hover:text-[#8a6d43] transition-colors duration-500">{title}</span>
        <span className="relative w-3.5 h-3.5 shrink-0" aria-hidden="true">
          <span className="absolute inset-x-0 top-1/2 h-px bg-[#15091C]" />
          <span className={`absolute inset-y-0 left-1/2 w-px bg-[#15091C] transition-opacity duration-500 ${open ? 'opacity-0' : 'opacity-100'}`} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease }} className="overflow-hidden">
            <div className="pb-6 text-[14px] font-light text-[#15091C]/70 leading-[1.9]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function BulletList({ text }) {
  const lines = String(text).split('\n').map((l) => l.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean);
  return (
    <ul className="space-y-2.5">
      {lines.map((l, i) => (
        <li key={i} className="flex items-start gap-3.5">
          <span className="w-1 h-1 rotate-45 bg-[#C8A97E] mt-[0.8em] shrink-0" />
          <span>{l}</span>
        </li>
      ))}
    </ul>
  );
}

const SubLabel = ({ children }) => <p className="text-[10px] uppercase tracking-[0.28em] text-[#15091C]/55 mb-3">{children}</p>;

/* ---------- gallery (thumbnails, hover zoom, swipe, lightbox) ---------- */

function Gallery({ images, active, setActive, title }) {
  const [zoom, setZoom] = useState(null);
  const [light, setLight] = useState(false);
  const touchX = useRef(null);
  const n = images.length;
  const go = useCallback((d) => setActive((a) => (a + d + n) % n), [n, setActive]);

  useEffect(() => {
    if (!light) return;
    window.__lenis?.stop();
    const key = (e) => { if (e.key === 'Escape') setLight(false); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); window.__lenis?.start(); };
  }, [light, go]);

  if (!n) return <div className="aspect-[4/5] bg-[#EFEAF2]" />;
  const img = images[active] || images[0];

  return (
    <div className="flex flex-col-reverse md:flex-row gap-3 md:gap-5">
      {n > 1 && (
        <div className="flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto md:max-h-[640px] hide-scrollbar md:w-[84px] shrink-0" role="tablist" aria-label="Product images">
          {images.map((im, i) => (
            <button key={im.url} type="button" role="tab" aria-selected={i === active} aria-label={`Show image ${i + 1}`} onClick={() => setActive(i)}
              className={`relative shrink-0 w-[60px] h-[75px] md:w-[84px] md:h-[104px] bg-[#F3EFF5] overflow-hidden transition-opacity duration-500 ${i === active ? 'ring-1 ring-[#C8A97E] opacity-100' : 'opacity-55 hover:opacity-100'}`}>
              <Image src={im.url} alt="" fill sizes="84px" className="object-cover mix-blend-multiply" />
            </button>
          ))}
        </div>
      )}

      <div
        className="relative flex-1 aspect-[4/5] bg-[#F3EFF5] overflow-hidden cursor-zoom-in select-none"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
        onClick={() => setLight(true)}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { if (touchX.current == null) return; const dx = e.changedTouches[0].clientX - touchX.current; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); touchX.current = null; }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={img.url} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0"
            style={{ transform: zoom ? 'scale(1.9)' : 'scale(1)', transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : 'center', transition: 'transform 0.5s cubic-bezier(0.16,1,0.3,1)' }}>
            <Image src={img.url} alt={img.alt || title} fill priority sizes="(max-width: 768px) 100vw, 46vw" className="object-cover mix-blend-multiply" />
          </motion.div>
        </AnimatePresence>
        {n > 1 && (
          <div className="absolute bottom-3 inset-x-0 flex justify-center gap-2 md:hidden pointer-events-none">
            {images.map((_, i) => <span key={i} className={`h-[3px] rounded-full transition-all duration-500 ${i === active ? 'w-6 bg-[#15091C]' : 'w-2 bg-[#15091C]/25'}`} />)}
          </div>
        )}
      </div>

      <AnimatePresence>
        {light && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} role="dialog" aria-modal="true" aria-label={`${title} images`}
            className="fixed inset-0 z-[150] bg-[#0E0612]/95 backdrop-blur-sm flex items-center justify-center" onClick={() => setLight(false)}>
            <div className="relative w-[92vw] h-[82vh] max-w-[1100px]" onClick={(e) => e.stopPropagation()}>
              <Image src={img.url} alt={img.alt || title} fill sizes="92vw" className="object-contain" />
            </div>
            <button type="button" onClick={() => setLight(false)} className="absolute top-6 right-6 text-white/70 hover:text-white text-[10px] uppercase tracking-[0.34em]">Close</button>
            {n > 1 && (
              <>
                <button type="button" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 md:left-10 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
                  <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M10 1L2 10l8 9" /></svg>
                </button>
                <button type="button" aria-label="Next image" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 md:right-10 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
                  <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 1l8 9-8 9" /></svg>
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Infographic images under the gallery (desktop) or after the buy box (mobile)
function Infographics({ items, className = '' }) {
  if (!items?.length) return null;
  return (
    <div className={`space-y-3 ${className}`}>
      {items.map((im) => (
        <div key={im.url} className="bg-white border border-[#15091C]/8 overflow-hidden">
          <Image src={im.url} alt={im.alt} width={im.width} height={im.height} sizes="(max-width: 1024px) 100vw, 46vw" className="w-full h-auto" />
        </div>
      ))}
    </div>
  );
}

/* ---------- check delivery date ---------- */

function DeliveryChecker() {
  const [pin, setPin] = useState('');
  const [est, setEst] = useState('');
  const [err, setErr] = useState('');

  const range = () => {
    const f = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const a = new Date(); a.setDate(a.getDate() + DELIVERY.minDays);
    const b = new Date(); b.setDate(b.getDate() + DELIVERY.maxDays);
    return `${f(a)} \u2013 ${f(b)}`;
  };

  useEffect(() => {
    try { const v = localStorage.getItem('sb_pin'); if (v && /^[1-9][0-9]{5}$/.test(v)) { setPin(v); setEst(range()); } } catch (e) {}
  }, []);

  const check = (e) => {
    e.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(pin)) { setErr('Please enter a valid 6-digit pincode.'); setEst(''); return; }
    setErr('');
    setEst(range());
    try { localStorage.setItem('sb_pin', pin); } catch (e2) {}
  };

  return (
    <div className="mt-6">
      <form onSubmit={check} className="flex items-center gap-3 border border-[#15091C]/15 focus-within:border-[#C8A97E] transition-colors duration-500 px-4">
        <Icon name="calendar" size={22} />
        <label htmlFor="pincode" className="sr-only">Pincode</label>
        <input id="pincode" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pin} placeholder="Check delivery date: enter pincode"
          onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setErr(''); }}
          className="flex-1 min-w-0 bg-transparent outline-none border-none focus:ring-0 py-3.5 text-[13px] tracking-[0.04em] placeholder:text-[#15091C]/40" />
        <button type="submit" className="text-[10px] uppercase tracking-[0.3em] text-[#8a6d43] hover:text-[#15091C] transition-colors duration-500 py-3.5">Check</button>
      </form>
      {err && <p role="alert" className="text-[12px] text-[#a4452c] mt-2">{err}</p>}
      {est && (
        <p role="status" className="text-[13px] text-[#15091C]/80 mt-2.5">
          Estimated delivery: <span className="font-medium text-[#15091C]">{est}</span>
          <span className="block text-[11px] font-light text-[#15091C]/50 mt-0.5">Estimate only. Orders are dispatched within 2 business days.</span>
        </p>
      )}
    </div>
  );
}

/* ---------- offers: tap to select, applied on Add to cart / Buy now ---------- */

function OffersSection({ offers, selected, onSelect, message }) {
  const [copied, setCopied] = useState('');
  const pick = async (code) => {
    const next = selected === code ? '' : code;
    onSelect(next);
    if (next) {
      try { await navigator.clipboard.writeText(next); } catch (e) {}
      setCopied(next);
      setTimeout(() => setCopied(''), 1800);
    }
  };
  return (
    <div className="mt-7" id="offers">
      <SubLabel>Offers</SubLabel>
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="border border-[#15091C]/10 bg-white px-4 py-3.5 flex items-start gap-3">
          <Icon name={SHIPPING_OFFER.icon} size={26} className="mt-0.5" />
          <span>
            <span className="block text-[13px] text-[#15091C] leading-snug">{SHIPPING_OFFER.title}</span>
            <span className="block text-[12px] font-light text-[#15091C]/65 mt-0.5">{SHIPPING_OFFER.description}</span>
          </span>
        </div>
        {offers.map((o) => {
          const on = selected === o.code;
          return (
            <button key={o.code} type="button" onClick={() => pick(o.code)} aria-pressed={on}
              className={`text-left border px-4 py-3.5 transition-colors duration-500 ${on ? 'border-[#8a6d43] bg-[#C8A97E]/20' : 'border-dashed border-[#C8A97E]/70 bg-[#C8A97E]/[0.07] hover:bg-[#C8A97E]/15'}`}>
              <span className="flex items-start gap-3">
                <Icon name="offer" size={26} className="mt-0.5" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-[#15091C] leading-snug">{o.title || o.description || 'Special offer'}</span>
                  {o.title && o.description && <span className="block text-[12px] font-light text-[#15091C]/65 mt-0.5">{o.description}</span>}
                  <span className="inline-block mt-2 border border-dashed border-[#8a6d43]/60 px-2.5 py-1 text-[11px] tracking-[0.2em] uppercase text-[#6d5530]">{o.code}</span>
                </span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#8a6d43] shrink-0 pt-0.5" aria-live="polite">{on ? 'Selected' : copied === o.code ? 'Copied' : 'Tap to use'}</span>
              </span>
            </button>
          );
        })}
      </div>
      {selected && !message && <p className="text-[11px] font-light text-[#15091C]/55 mt-2.5">{selected} will be applied when you add to cart or buy now.</p>}
      {message && <p role="status" className={`text-[12px] mt-2.5 ${message.ok ? 'text-[#6d5530]' : 'text-[#a4452c]'}`}>{message.message}</p>}
    </div>
  );
}

/* ---------- tab content blocks ---------- */

export function InfoTab({ data, variant }) {
  const hasDesc = data.descriptionHtml || data.description;
  return (
    <div className="space-y-7">
      {hasDesc && (data.descriptionHtml ? <div className="policy-prose" dangerouslySetInnerHTML={{ __html: data.descriptionHtml }} /> : <p>{data.description}</p>)}

      {data.badges.length > 0 && (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-3.5">
          {data.badges.map((b) => {
            const ic = iconFor(b);
            return (
              <li key={b} className="flex items-center gap-3 text-[13px] text-[#15091C]/80">
                {ic ? <Icon name={ic} size={26} /> : <span className="w-1 h-1 rotate-45 bg-[#C8A97E] mx-2" />}
                <span>{b}</span>
              </li>
            );
          })}
        </ul>
      )}

      {(data.helpsWith.length > 0 || data.worksBestFor) && (
        <div className="grid sm:grid-cols-2 gap-6">
          {data.helpsWith.length > 0 && (
            <div>
              <SubLabel>Helps with</SubLabel>
              <ul className="space-y-2">{data.helpsWith.map((h) => <li key={h} className="flex items-center gap-2.5"><span className="w-1 h-1 rotate-45 bg-[#C8A97E] shrink-0" />{h}</li>)}</ul>
            </div>
          )}
          {data.worksBestFor && (<div><SubLabel>Works best for</SubLabel><p>{data.worksBestFor}</p></div>)}
        </div>
      )}

      {data.keyBenefits && (<div><SubLabel>Key benefits</SubLabel><BulletList text={data.keyBenefits} /></div>)}
      {data.ingredients && !data.fullIngredients && (<div><SubLabel>Ingredients</SubLabel><p>{data.ingredients}</p></div>)}
      {data.fullIngredients && (<div><SubLabel>Full ingredients</SubLabel><p className="whitespace-pre-wrap">{data.fullIngredients}</p></div>)}
    </div>
  );
}

/* ---------- "Notes information" accordion: top / heart / base notes as text ---------- */

export function NotesInfoTab({ tiers = [], scores = null }) {
  return (
    <div className="space-y-6">
      {tiers.map((t) => (
        <div key={t.key}>
          <div className="flex items-center gap-3 mb-3">
            <Icon name={t.icon} size={28} />
            <div>
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#8a6d43]">{t.title}</p>
              <p className="text-[13px] text-[#15091C]/70">{t.caption}</p>
            </div>
          </div>
          <ul className="flex flex-wrap gap-2.5">
            {t.items.map((it) => (
              <li key={it.name} title={it.description || undefined} className="border border-[#15091C]/15 px-4 py-2 text-[14px] text-[#15091C]">{it.name}</li>
            ))}
          </ul>
        </div>
      ))}
      {scores && (
        <div>
          <SubLabel>How it wears</SubLabel>
          <div className="space-y-3.5">
            {[['Longevity', scores.longevity], ['Projection', scores.projection], ['Intensity', scores.intensity]].filter(([, v]) => v).map(([name, v]) => (
              <div key={name} className="flex items-center gap-4">
                <span className="w-24 text-[13px] tracking-[0.08em] text-[#15091C]/80">{name}</span>
                <span className="flex-1 flex gap-1" aria-hidden="true">
                  {Array.from({ length: 10 }).map((_, i) => <span key={i} className={`h-[3px] flex-1 ${i < v ? 'bg-[#C8A97E]' : 'bg-[#15091C]/10'}`} />)}
                </span>
                <span className="w-10 text-right text-[13px] tabular-nums text-[#15091C]/75">{v}/10</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function HowToTab({ data }) {
  const lines = (data.howToUse ? data.howToUse.split('\n') : DEFAULT_HOW_TO_USE).map((l) => l.replace(/^\s*(?:[-\u2022*]|\d+[.)](?!\d))\s*/, '').trim()).filter(Boolean);
  if (lines.length === 1) return <p>{lines[0]}</p>;
  return (
    <ol className="space-y-4">
      {lines.map((st, i) => (
        <li key={i} className="flex items-start gap-4">
          <span className="font-serif text-2xl leading-none text-[#C8A97E] w-5 shrink-0">{i + 1}</span>
          <span className="pt-0.5">{st}</span>
        </li>
      ))}
    </ol>
  );
}

export function AdditionalTab({ data, variant }) {
  const auto = [];
  if (data.hasOptions && variant && variant.title !== 'Default Title') auto.push({ label: data.optionName, value: variant.title });
  if (data.vendor) auto.push({ label: 'Brand', value: data.vendor });
  if (variant?.sku) auto.push({ label: 'SKU', value: variant.sku });
  const rows = [...data.additionalInfo, ...auto.filter((a) => !data.additionalInfo.some((r) => r.label.toLowerCase() === a.label.toLowerCase()))];
  if (!rows.length) return null;
  return (
    <dl className="divide-y divide-[#15091C]/8 border-y border-[#15091C]/8">
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[130px_1fr] gap-4 py-3">
          <dt className="text-[11px] uppercase tracking-[0.2em] text-[#15091C]/55 pt-0.5">{r.label}</dt>
          <dd className="text-[#15091C]/85">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Text blocks with an icon: used by "Why choose us" and "About our products"
function TitleTextList({ items, fallbackIcon }) {
  if (!items.some((a) => a.title)) {
    return <div className="space-y-4">{items.map((a, i) => <p key={i}>{a.text}</p>)}</div>;
  }
  return (
    <ul className="space-y-6">
      {items.map((a, i) => {
        const ic = a.icon || iconFor(a.title) || fallbackIcon;
        return (
          <li key={`${a.title}-${i}`} className="flex items-start gap-4">
            {ic ? <Icon name={ic} size={32} className="mt-0.5" /> : <span className="w-1 h-1 rotate-45 bg-[#C8A97E] mt-3 mx-3 shrink-0" />}
            <div>
              {a.title && <p className="font-serif text-xl text-[#15091C] leading-tight mb-1.5">{a.title}</p>}
              {a.text && <p>{a.text}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function AboutTab({ items = ABOUT_PRODUCTS }) {
  return <TitleTextList items={items} fallbackIcon="botanical" />;
}

export function WhyChooseTab({ items = [] }) {
  return <TitleTextList items={items} fallbackIcon="skin-friendly" />;
}

export function KeyFeaturesTab({ data }) {
  return <BulletList text={data.keyFeatures} />;
}

// Best seasons + occasions as chips (metafields `seasons`, `occasions`, `season_occasion_note`)
export function SeasonTab({ data }) {
  const chips = (list) => (
    <ul className="flex flex-wrap gap-2.5">
      {list.map((x) => <li key={x} className="border border-[#C8A97E]/60 bg-[#C8A97E]/10 px-4 py-2 text-[14px] text-[#15091C] first-letter:uppercase">{x}</li>)}
    </ul>
  );
  return (
    <div className="space-y-6">
      {data.seasons.length > 0 && (<div><SubLabel>Best seasons</SubLabel>{chips(data.seasons)}</div>)}
      {data.occasions.length > 0 && (<div><SubLabel>Best occasions</SubLabel>{chips(data.occasions)}</div>)}
      {data.seasonNote && <p>{data.seasonNote}</p>}
    </div>
  );
}

/* ---------- frequently bought together (only if `bundle_products` is set) ---------- */

function Bundle({ data, variant, imageUrl }) {
  const { addToCart } = useCart();
  const items = useMemo(() => [
    { key: 'self', title: data.title, image: imageUrl, price: variant?.price || data.fallbackPrice, compareAt: variant?.compareAt, variantId: variant?.id, available: !!variant, self: true },
    ...data.bundle.map((b) => ({ key: b.id, title: b.title, image: b.image, price: b.price, compareAt: b.compareAt, variantId: b.variantId, available: b.available })),
  ], [data, variant, imageUrl]);
  const [on, setOn] = useState(() => new Set(['self', ...data.bundle.map((b) => b.id)]));
  const chosen = items.filter((i) => on.has(i.key) && i.available);
  const total = chosen.reduce((t, i) => t + i.price, 0);
  const toggle = (k) => setOn((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const addAll = () => chosen.forEach((i) => addToCart({ id: i.variantId, title: i.title, image: i.image, price: i.price }, 1));

  return (
    <section className="bg-white border-y border-[#15091C]/5 py-12 md:py-20">
      <div className="max-w-[1100px] mx-auto px-5 md:px-12">
        <h2 className="font-serif text-3xl sm:text-4xl md:text-6xl leading-[1] tracking-tight text-[#15091C] mb-8 md:mb-12">Frequently bought together</h2>
        <div className="flex flex-col md:flex-row md:items-stretch gap-4 md:gap-4">
          {items.map((i, idx) => (
            <div key={i.key} className="flex md:flex-1 items-center gap-3 md:gap-4">
              <div className={`relative flex-1 border ${on.has(i.key) ? 'border-[#C8A97E]' : 'border-[#15091C]/10'} bg-[#F9F7FA] p-3 md:p-4 transition-colors duration-500`}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={on.has(i.key) && i.available} disabled={i.self || !i.available} onChange={() => toggle(i.key)} className="mt-1 accent-[#8a6d43]" />
                  <span className="min-w-0 flex-1">
                    <span className="relative block w-full aspect-square bg-[#F3EFF5] mb-3 overflow-hidden">
                      {i.image && <Image src={i.image} alt={i.title} fill sizes="200px" className="object-cover mix-blend-multiply" />}
                    </span>
                    <span className="block font-serif text-lg md:text-xl leading-tight text-[#15091C] line-clamp-2">{i.title}</span>
                    <span className="block text-[12px] tracking-[0.14em] text-[#15091C]/70 mt-1">
                      {i.available ? money(i.price) : 'Sold out'}
                      {i.available && i.compareAt > i.price && <s className="ml-2 text-[#15091C]/40">{money(i.compareAt)}</s>}
                    </span>
                  </span>
                </label>
              </div>
              {idx < items.length - 1 && <span className="text-2xl font-light text-[#15091C]/40 self-center">+</span>}
            </div>
          ))}
        </div>
        <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-t border-[#15091C]/10 pt-6">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#15091C]/60">Total <span className="ml-3 font-sans text-2xl tracking-wide text-[#15091C]">{money(total)}</span></p>
          <button type="button" onClick={addAll} disabled={!chosen.length} className="bg-[#15091C] text-white text-[11px] uppercase tracking-[0.34em] px-10 py-4 hover:bg-[#C8A97E] hover:text-[#15091C] disabled:opacity-40 transition-colors duration-700">
            Add {chosen.length} to cart
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- "What makes us different" banner ---------- */

function DifferentBanner() {
  return (
    <section className="relative bg-[#15091C] text-white py-12 md:py-20 overflow-hidden" aria-labelledby="different-title">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] md:w-[900px] md:h-[500px] bg-[#C8A97E]/[0.07] blur-[100px] rounded-full pointer-events-none" />
      <div className="relative max-w-[1200px] mx-auto px-5 md:px-12">
        <motion.h2 id="different-title" initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
          className="font-serif text-3xl sm:text-4xl md:text-6xl leading-[1] tracking-tight text-center mb-9 md:mb-14">{DIFFERENT.title}</motion.h2>
        <motion.ul initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-7 md:gap-y-10">
          {DIFFERENT.items.map((it) => (
            <motion.li key={it.title} variants={reveal} className="flex items-start gap-4 md:gap-5">
              <Icon name={it.icon} size={40} className="mt-0.5" />
              <div>
                <h3 className="font-serif text-xl md:text-2xl leading-tight mb-1.5">{it.title}</h3>
                <p className="text-[13px] md:text-[14px] font-light text-white/65 leading-[1.75]">{it.text}</p>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

/* ---------- "What makes us better": your own image, or a comparison table ---------- */

const CheckIcon = () => (<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#2f7d4f" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="Yes" role="img" className="shrink-0 mt-0.5"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>);
const CrossIcon = () => (<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#b04a3a" strokeWidth="1.8" strokeLinecap="round" aria-label="No" role="img" className="shrink-0 mt-0.5"><path d="M4 4l8 8M12 4l-8 8" /></svg>);

function ComparisonTable({ rows, title }) {
  return (
    <section className="bg-[#F9F7FA] py-12 md:py-20" aria-labelledby="compare-title">
      <div className="max-w-[1100px] mx-auto px-5 md:px-12">
        <motion.h2 id="compare-title" initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
          className="font-serif text-3xl sm:text-4xl md:text-6xl leading-[1] tracking-tight text-center text-[#15091C] mb-8 md:mb-12">{title}</motion.h2>

        {/* desktop: three aligned columns */}
        <div className="hidden md:grid grid-cols-[1fr_minmax(210px,0.75fr)_1fr]" role="table" aria-label={title}>
          <div className="bg-[#15091C] text-[#D9BE94] text-[10px] uppercase tracking-[0.3em] text-center py-3.5" role="columnheader">{COMPARISON.oursLabel}</div>
          <div aria-hidden="true" />
          <div className="bg-[#6b6270] text-white text-[10px] uppercase tracking-[0.3em] text-center py-3.5" role="columnheader">{COMPARISON.othersLabel}</div>
          {rows.map((r, i) => (
            <div key={i} className="contents" role="row">
              <div className="bg-white border-b border-[#15091C]/8 px-6 py-5 flex items-start gap-3 text-[14px] text-[#15091C]/85 leading-snug" role="cell"><CheckIcon />{r.ours}</div>
              <div className="bg-[#15091C] border-b border-white/10 px-5 py-5 flex items-center justify-center text-center font-serif text-xl text-white leading-snug" role="cell">{r.feature}</div>
              <div className="bg-[#EFEBF1] border-b border-[#15091C]/8 px-6 py-5 flex items-start gap-3 text-[14px] text-[#15091C]/70 leading-snug" role="cell"><CrossIcon />{r.others}</div>
            </div>
          ))}
        </div>

        {/* mobile: one card per feature */}
        <div className="md:hidden space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="overflow-hidden border border-[#15091C]/10">
              <p className="bg-[#15091C] text-white font-serif text-lg text-center px-4 py-2.5">{r.feature}</p>
              <p className="bg-white px-4 py-3.5 flex items-start gap-3 text-[13.5px] text-[#15091C]/85 leading-snug"><CheckIcon /><span><span className="block text-[9.5px] uppercase tracking-[0.24em] text-[#8a6d43] mb-1">{COMPARISON.oursLabel}</span>{r.ours}</span></p>
              <p className="bg-[#EFEBF1] px-4 py-3.5 flex items-start gap-3 text-[13.5px] text-[#15091C]/70 leading-snug"><CrossIcon /><span><span className="block text-[9.5px] uppercase tracking-[0.24em] text-[#6b6270] mb-1">{COMPARISON.othersLabel}</span>{r.others}</span></p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Uploaded image (product > store-wide) wins. Otherwise: icon banner + comparison table.
function DifferentSection({ compare }) {
  const title = compare?.title || COMPARISON.title;
  const d = compare?.image || compare?.mobile || null;
  const m = compare?.mobile || compare?.image || null;

  if (d) {
    const same = d.url === m.url;
    return (
      <section className="bg-[#F9F7FA] py-6 md:py-14" aria-labelledby="different-img-title">
        <h2 id="different-img-title" className="sr-only">{title}</h2>
        <div className="max-w-[1200px] mx-auto md:px-12">
          <Image src={d.url} alt={d.alt || title} width={d.width} height={d.height} sizes="(max-width: 768px) 100vw, 1100px" className={`${same ? '' : 'hidden md:block'} w-full h-auto`} />
          {!same && <Image src={m.url} alt={m.alt || title} width={m.width} height={m.height} sizes="100vw" className="md:hidden w-full h-auto" />}
        </div>
      </section>
    );
  }
  const rows = compare?.rows?.length ? compare.rows : COMPARISON.rows;
  return (
    <>
      <DifferentBanner />
      <ComparisonTable rows={rows} title={title} />
    </>
  );
}

/* ---------- reels: short vertical videos from Shopify (this product's, or the store-wide ones) ---------- */

function ReelModal({ items, index, setIndex, onClose, onAdd, soldOut }) {
  const n = items.length;
  const go = useCallback((d) => setIndex((i) => (i + d + n) % n), [n, setIndex]);
  useEffect(() => {
    window.__lenis?.stop();
    const key = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); window.__lenis?.start(); };
  }, [go, onClose]);
  const m = items[index];
  if (!m) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} role="dialog" aria-modal="true" aria-label="Video"
      className="fixed inset-0 z-[160] bg-[#0E0612]/95 backdrop-blur-sm flex flex-col items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-h-[76vh] w-auto max-w-[92vw] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <video key={m.src} src={m.src} poster={m.poster || undefined} controls autoPlay playsInline loop className="max-h-[76vh] max-w-[92vw] w-auto bg-black" />
      </div>
      <div className="mt-4 flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
        {m.title && <p className="text-[12px] uppercase tracking-[0.24em] text-white/80 text-center max-w-xs">{m.title}</p>}
        <button type="button" disabled={soldOut} onClick={() => { onAdd(); onClose(); }} className="bg-[#C8A97E] text-[#15091C] text-[11px] uppercase tracking-[0.3em] px-9 py-3.5 hover:bg-white disabled:opacity-50 transition-colors duration-500">
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
      <button type="button" onClick={onClose} className="absolute top-5 right-5 text-white/70 hover:text-white text-[11px] uppercase tracking-[0.34em] p-2">Close</button>
      {n > 1 && (
        <>
          <button type="button" aria-label="Previous video" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-2 md:left-8 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
            <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M10 1L2 10l8 9" /></svg>
          </button>
          <button type="button" aria-label="Next video" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-2 md:right-8 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
            <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 1l8 9-8 9" /></svg>
          </button>
        </>
      )}
    </motion.div>
  );
}

/* ---------- small floating video in the bottom-left corner (like Hyphen) ---------- */

export function CornerVideo({ video, productTitle, soldOut, onAdd }) {
  const [closed, setClosed] = useState(true); // hidden until we know the visitor has not closed it
  const [open, setOpen] = useState(false);
  const [calm, setCalm] = useState(false);

  useEffect(() => {
    let c = false;
    try { c = sessionStorage.getItem('sb_corner_closed') === '1'; } catch (e) {}
    setClosed(c);
    setCalm(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  if (!video || closed) return null;
  const close = () => { setClosed(true); try { sessionStorage.setItem('sb_corner_closed', '1'); } catch (e) {} };

  return (
    <>
      <div className="corner-video fixed left-3 md:left-6 bottom-5 md:bottom-6 z-40 w-[84px] md:w-[116px]">
        <div className="group relative aspect-[9/16] overflow-hidden rounded-[14px] border border-white/70 bg-[#15091C] shadow-[0_12px_32px_rgba(21,9,28,0.35)]">
          <button type="button" onClick={() => setOpen(true)} aria-label={`Play video${video.title ? `: ${video.title}` : ` about ${productTitle}`}`} className="absolute inset-0 w-full h-full">
            {calm && video.poster ? (
              <Image src={video.poster} alt="" fill sizes="116px" className="object-cover" />
            ) : (
              <video src={video.src} poster={video.poster || undefined} muted autoPlay={!calm} loop playsInline preload="metadata" className="w-full h-full object-cover" />
            )}
            <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/55 via-transparent to-transparent" />
            <span className="absolute left-2 bottom-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center group-hover:bg-[#C8A97E] transition-colors duration-500">
              <svg width="10" height="12" viewBox="0 0 14 16" fill="#15091C" aria-hidden="true"><path d="M2 1.5v13l11-6.500z" /></svg>
            </span>
          </button>
          <button type="button" onClick={close} aria-label="Close video" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/55 hover:bg-black/80 text-white text-[15px] leading-none flex items-center justify-center transition-colors">&times;</button>
        </div>
      </div>
      <AnimatePresence>
        {open && <ReelModal items={[video]} index={0} setIndex={() => {}} onClose={() => setOpen(false)} onAdd={onAdd} soldOut={soldOut} />}
      </AnimatePresence>
    </>
  );
}

export function ReelsSection({ reels, productTitle, price, soldOut, onAdd }) {
  const [idx, setIdx] = useState(null);
  if (!reels?.length) return null;
  return (
    <section id="reels" aria-labelledby="reels-title" className="bg-white border-y border-[#15091C]/5 py-12 md:py-20">
      <div className="max-w-[1300px] mx-auto px-5 md:px-12 flex flex-col">
        <motion.h2 id="reels-title" initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
          className="font-serif text-4xl sm:text-5xl md:text-6xl leading-[1] tracking-tight text-[#15091C] mb-7 md:mb-10">Watch &amp; shop</motion.h2>
        <ScrollProgress forId="car-reels" inset={false} />
        <div id="car-reels" className="flex gap-3 md:gap-5 overflow-x-auto overscroll-x-contain snap-x snap-mandatory hide-scrollbar -mx-5 px-5 md:mx-0 md:px-0 pb-1">
          {reels.map((r, i) => (
            <div key={`${r.src}-${i}`} className="shrink-0 snap-start w-[52vw] sm:w-[34vw] md:w-[210px] lg:w-[230px]">
              <button type="button" onClick={() => setIdx(i)} aria-label={`Play video${r.title ? `: ${r.title}` : ''}`}
                className="group relative block w-full aspect-[9/16] overflow-hidden bg-[#15091C]">
                {r.poster ? (
                  <Image src={r.poster} alt="" fill sizes="230px" className="object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-105" />
                ) : (
                  <video src={`${r.src}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-105" />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/70 via-transparent to-[#15091C]/10" />
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-white/70 bg-black/25 backdrop-blur-sm flex items-center justify-center group-hover:bg-[#C8A97E]/80 transition-colors duration-500">
                  <svg width="14" height="16" viewBox="0 0 14 16" fill="white" aria-hidden="true"><path d="M2 1.5v13l11-6.500z" /></svg>
                </span>
                {r.title && <span className="absolute left-3 right-3 bottom-3 text-[11px] uppercase tracking-[0.16em] text-white/90 text-left line-clamp-2">{r.title}</span>}
              </button>
              <p className="mt-3 text-[13px] text-[#15091C] truncate">{productTitle}</p>
              <p className="text-[12px] tracking-[0.12em] text-[#15091C]/70">{money(price)}</p>
              <button type="button" onClick={onAdd} disabled={soldOut}
                className="mt-2.5 w-full bg-[#15091C] text-white text-[10.5px] uppercase tracking-[0.28em] py-3 hover:bg-[#C8A97E] hover:text-[#15091C] disabled:opacity-50 transition-colors duration-500">
                {soldOut ? 'Sold out' : 'Add to cart'}
              </button>
            </div>
          ))}
        </div>
      </div>
      <AnimatePresence>
        {idx !== null && <ReelModal items={reels} index={idx} setIndex={setIdx} onClose={() => setIdx(null)} onAdd={onAdd} soldOut={soldOut} />}
      </AnimatePresence>
    </section>
  );
}

/* ---------- reviews: videos, images, text ---------- */

function MediaModal({ items, index, setIndex, onClose }) {
  const n = items.length;
  const go = useCallback((d) => setIndex((i) => (i + d + n) % n), [n, setIndex]);
  useEffect(() => {
    window.__lenis?.stop();
    const key = (e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); window.__lenis?.start(); };
  }, [go, onClose]);
  const m = items[index];
  if (!m) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} role="dialog" aria-modal="true" aria-label="Customer media"
      className="fixed inset-0 z-[160] bg-[#0E0612]/95 backdrop-blur-sm flex flex-col items-center justify-center p-4" onClick={onClose}>
      <div className="relative max-h-[78vh] w-auto max-w-[92vw] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        {m.kind === 'video' ? (
          <video key={m.src} src={m.src} poster={m.poster || undefined} controls autoPlay playsInline className="max-h-[78vh] max-w-[92vw] w-auto bg-black" />
        ) : (
          <Image src={m.src} alt={`Photo from ${m.name}`} width={900} height={1200} className="max-h-[78vh] w-auto h-auto max-w-[92vw] object-contain" />
        )}
      </div>
      <div className="mt-4 max-w-md text-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center"><Stars value={m.rating} size={14} /></div>
        <p className="text-[11px] uppercase tracking-[0.24em] text-white/70 mt-2">{m.name}</p>
        {m.body && <p className="text-[13px] font-light text-white/70 mt-2 line-clamp-3">{m.body}</p>}
      </div>
      <button type="button" onClick={onClose} className="absolute top-5 right-5 text-white/70 hover:text-white text-[10px] uppercase tracking-[0.34em] p-2">Close</button>
      {n > 1 && (
        <>
          <button type="button" aria-label="Previous" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-2 md:left-8 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
            <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M10 1L2 10l8 9" /></svg>
          </button>
          <button type="button" aria-label="Next" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-2 md:right-8 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
            <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M2 1l8 9-8 9" /></svg>
          </button>
        </>
      )}
    </motion.div>
  );
}

function Reviews({ data }) {
  const [shown, setShown] = useState(6);
  const [mIdx, setMIdx] = useState(null);
  const [writing, setWriting] = useState(false);
  const { rating, reviews } = data;

  // Every review with a video or photo becomes a card in the "short video" strip
  // (hooks stay above the early return so their order never changes)
  const media = useMemo(() => reviews.flatMap((r, ri) => {
    if (r.video) return [{ kind: 'video', src: r.video.url, poster: r.video.poster, name: r.name, rating: r.rating, body: r.body, ri }];
    if (r.photo) return [{ kind: 'photo', src: r.photo, name: r.name, rating: r.rating, body: r.body, ri }];
    return [];
  }), [reviews]);
  const mediaOf = (ri) => media.findIndex((m) => m.ri === ri);
  const fmt = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };

  return (
    <section id="reviews" className="bg-[#F9F7FA] py-12 md:py-24 border-t border-[#15091C]/5">
      <div className="max-w-[1200px] mx-auto px-5 md:px-12">
        <motion.h2 initial="hidden" whileInView="visible" viewport={vp} variants={reveal} className="font-serif text-4xl sm:text-5xl md:text-7xl leading-[1] tracking-tight text-[#15091C] mb-8 md:mb-14">Customer reviews</motion.h2>
        <div className="grid lg:grid-cols-[280px_1fr] gap-8 lg:gap-20">
          <div>
            {rating ? (
              <>
                <p className="font-serif text-6xl md:text-7xl text-[#15091C] leading-none">{rating.avg.toFixed(1)}</p>
                <div className="mt-3"><Stars value={rating.avg} size={18} /></div>
                <p className="text-[13px] tracking-[0.1em] text-[#15091C]/70 mt-2.5">Based on {rating.count} review{rating.count > 1 ? 's' : ''}</p>
                {rating.dist && (
                  <div className="mt-6 space-y-2.5 max-w-xs">
                    {rating.dist.map((d) => (
                      <div key={d.stars} className="flex items-center gap-3 text-[13px] text-[#15091C]/75">
                        <span className="w-3">{d.stars}</span>
                        <div className="flex-1 h-[3px] bg-[#15091C]/10"><div className="h-full bg-[#C8A97E]" style={{ width: `${(d.count / rating.count) * 100}%` }} /></div>
                        <span className="w-6 text-right">{d.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-[15px] text-[#15091C]/80 leading-[1.8] max-w-[16rem]">No reviews yet. Be the first to share your experience.</p>
            )}
            <button type="button" onClick={() => setWriting((w) => !w)} aria-expanded={writing}
              className="mt-7 border border-[#15091C] text-[#15091C] text-[11px] uppercase tracking-[0.3em] px-8 py-4 hover:bg-[#15091C] hover:text-white transition-colors duration-500">
              {writing ? 'Close' : 'Write a review'}
            </button>
          </div>

          <div className="min-w-0">
            {writing && (
              <div className="mb-10 bg-white border border-[#15091C]/10 p-6 md:p-8">
                <ReviewForm productId={data.id} productTitle={data.title} />
              </div>
            )}
            {media.length > 0 && (
              <div className="mb-10 md:mb-12">
                <SubLabel>Customer videos and photos</SubLabel>
                <div className="flex gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory hide-scrollbar -mx-5 px-5 md:mx-0 md:px-0 pb-1">
                  {media.map((m, i) => (
                    <button key={i} type="button" onClick={() => setMIdx(i)} aria-label={`${m.kind === 'video' ? 'Play video' : 'View photo'} from ${m.name}`}
                      className="group relative shrink-0 snap-start w-[42vw] sm:w-[28vw] md:w-[170px] lg:w-[180px] aspect-[9/16] overflow-hidden bg-[#15091C] text-left">
                      {m.kind === 'video' && !m.poster ? (
                        <video src={`${m.src}#t=0.1`} muted playsInline preload="metadata" className="absolute inset-0 w-full h-full object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-105" />
                      ) : (
                        <Image src={m.poster || m.src} alt="" fill sizes="180px" className="object-cover transition-transform duration-[1.2s] ease-luxe group-hover:scale-105" />
                      )}
                      <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/80 via-transparent to-[#15091C]/10" />
                      {m.kind === 'video' && (
                        <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-white/70 bg-black/25 backdrop-blur-sm flex items-center justify-center group-hover:bg-[#C8A97E]/80 transition-colors duration-500">
                          <svg width="14" height="16" viewBox="0 0 14 16" fill="white" aria-hidden="true"><path d="M2 1.5v13l11-6.500z" /></svg>
                        </span>
                      )}
                      <span className="absolute left-3 right-3 bottom-3 block">
                        <Stars value={m.rating} size={11} />
                        <span className="block text-[10px] uppercase tracking-[0.18em] text-white/85 mt-1.5 truncate">{m.name}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-x-10 gap-y-8 md:gap-y-10">
              {reviews.slice(0, shown).map((r, i) => (
                <article key={i} className="border-t border-[#15091C]/10 pt-5">
                  <div className="flex items-center justify-between gap-4 mb-3">
                    <Stars value={r.rating} size={13} />
                    {r.date && <time className="text-[11px] tracking-[0.12em] text-[#15091C]/45" dateTime={r.date}>{fmt(r.date)}</time>}
                  </div>
                  {r.title && <h3 className="font-serif text-xl md:text-2xl leading-snug text-[#15091C] mb-1.5">{r.title}</h3>}
                  {r.body && <p className="text-[14px] font-light text-[#15091C]/70 leading-[1.85]">{r.body}</p>}
                  {(r.photo || r.video) && mediaOf(i) >= 0 && (
                    <button type="button" onClick={() => setMIdx(mediaOf(i))} className="mt-3 text-[10px] uppercase tracking-[0.26em] text-[#8a6d43] hover:text-[#15091C] transition-colors">
                      {r.video ? 'Watch video' : 'View photo'}
                    </button>
                  )}
                  <p className="mt-3 text-[11px] uppercase tracking-[0.22em] text-[#15091C]/55">
                    {r.name}{r.verified && <span className="ml-3 text-[#8a6d43]">Verified purchase</span>}
                  </p>
                </article>
              ))}
            </div>
            {shown < reviews.length && (
              <button type="button" onClick={() => setShown((s) => s + 6)} className="mt-10 border border-[#15091C] text-[#15091C] text-[10px] uppercase tracking-[0.34em] px-9 py-4 hover:bg-[#15091C] hover:text-white transition-colors duration-500">
                Show more reviews
              </button>
            )}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {mIdx !== null && <MediaModal items={media} index={mIdx} setIndex={setMIdx} onClose={() => setMIdx(null)} />}
      </AnimatePresence>
    </section>
  );
}

/* ---------- main ---------- */

export default function ProductView({ data, offers = [], recommendations = [], faq = null, noteTiers = [], compare = null, content = null, reels = [], corner = null }) {
  const { addToCart, applyDiscount } = useCart();
  const firstAvail = data.variants.find((v) => v.available) || data.variants[0] || null;
  const [variantId, setVariantId] = useState(firstAvail?.id);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState('info');
  const [showBar, setShowBar] = useState(false);
  const [buying, setBuying] = useState(false);
  const [buyErr, setBuyErr] = useState('');
  const [offer, setOffer] = useState('');          // offer code the customer tapped
  const [offerMsg, setOfferMsg] = useState(null);
  const addRef = useRef(null);

  const variant = data.variants.find((v) => v.id === variantId) || firstAvail;
  const price = variant?.price ?? data.fallbackPrice;
  const compareAt = variant?.compareAt && variant.compareAt > price ? variant.compareAt : null;
  const off = compareAt ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const soldOut = !variant || !variant.available;
  const images = data.images;
  const saving = compareAt ? compareAt - price : 0;
  const toFreeShip = FREE_SHIPPING_ABOVE - price * qty; // this selection only, not the whole cart
  const highlights = data.keyBenefits.split('\n').map((l) => l.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean).slice(0, 3);
  const label = data.hasOptions && variant && variant.title !== 'Default Title' ? `${data.title} (${variant.title})` : data.title;

  const pick = (v) => {
    setVariantId(v.id);
    if (v.image) { const i = images.findIndex((im) => im.url === v.image); if (i >= 0) setActive(i); }
  };

  useEffect(() => {
    const el = addRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // tell the WhatsApp button when the mobile "Add to cart" bar is showing
  useEffect(() => {
    document.body.dataset.stickybar = showBar ? '1' : '';
    return () => { delete document.body.dataset.stickybar; };
  }, [showBar]);

  // coming back from checkout with the Back button must not leave "Buy now" stuck
  useEffect(() => {
    const reset = () => setBuying(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const add = async () => {
    if (!variant || soldOut) return;
    addToCart({ id: variant.id, title: label, image: (variant.image || images[0]?.url) ?? null, price }, qty);
    if (offer) {
      const res = await applyDiscount(offer); // queued after the add, so the cart exists by then
      setOfferMsg(res);
      setTimeout(() => setOfferMsg(null), 5000);
    }
  };

  // Buy now: a fresh one-item cart straight to Shopify checkout (your normal cart is untouched)
  const buyNow = async () => {
    if (!variant || soldOut || buying) return;
    setBuying(true); setBuyErr('');
    try {
      const cart = await cartCreate([{ merchandiseId: variant.id, quantity: qty }], offer ? [offer] : []);
      if (!cart?.checkoutUrl) throw new Error('no checkout url');
      window.location.href = cart.checkoutUrl;
    } catch (e) {
      setBuying(false);
      setBuyErr('We could not start checkout. Please try again.');
    }
  };

  const toggle = (k) => setOpen((o) => (o === k ? '' : k));
  const hasInfoTab = data.descriptionHtml || data.description || data.badges.length || data.helpsWith.length || data.worksBestFor || data.keyBenefits || data.ingredients || data.fullIngredients;
  const hasSeason = data.seasons.length > 0 || data.occasions.length > 0 || !!data.seasonNote;
  const hasAdditional = data.additionalInfo.length > 0 || data.vendor || variant?.sku || (data.hasOptions && variant && variant.title !== 'Default Title');

  return (
    <div className="bg-[#F9F7FA] text-[#15091C]">

      {/* PURCHASE: left = images + infographic, right = buy box */}
      <section className="pt-[104px] md:pt-[140px] pb-12 md:pb-20">
        <div className="max-w-[1400px] mx-auto px-5 md:px-12 grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-16 items-start">
          <div className="min-w-0">
            <Gallery images={images} active={active} setActive={setActive} title={data.title} />
            <Infographics items={data.infographics} className="hidden lg:block mt-6" />
          </div>

          <div className="lg:sticky lg:top-28 min-w-0">
            <motion.div initial="hidden" animate="visible" variants={stagger}>
              <motion.div variants={reveal} className="flex items-start justify-between gap-4">
                <h1 className="font-serif text-4xl md:text-6xl leading-[1.02] tracking-tight min-w-0">{data.title}</h1>
                <ShareMenu title={data.title} />
              </motion.div>
              {data.subtitle && <motion.p variants={reveal} className="mt-3 text-[15px] font-light text-[#15091C]/65 leading-[1.7] max-w-lg">{data.subtitle}</motion.p>}

              {data.rating && (
                <motion.a variants={reveal} href="#reviews" className="mt-4 inline-flex items-center gap-3 group">
                  <Stars value={data.rating.avg} />
                  <span className="text-[12px] tracking-[0.12em] text-[#15091C]/70 group-hover:text-[#8a6d43] transition-colors">{data.rating.avg.toFixed(1)} ({data.rating.count})</span>
                </motion.a>
              )}

              <motion.div variants={reveal} className="mt-5 flex items-baseline gap-4 flex-wrap">
                <span className="font-sans text-3xl tracking-wide">{money(price)}</span>
                {compareAt && <s className="text-lg text-[#15091C]/40">{money(compareAt)}</s>}
                {off > 0 && <span className="text-[10px] uppercase tracking-[0.24em] bg-[#C8A97E]/20 text-[#6d5530] px-3 py-1.5">{off}% off</span>}
              </motion.div>
              {saving > 0 && <motion.p variants={reveal} className="mt-2 text-[13px] text-[#2f7d4f]">You save {money(saving)}</motion.p>}

              {highlights.length > 0 && (
                <motion.ul variants={reveal} className="mt-5 space-y-2">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2.5 text-[13.5px] text-[#15091C]/80 leading-[1.6]"><CheckIcon />{h}</li>
                  ))}
                </motion.ul>
              )}

              {data.hasOptions && (
                <motion.div variants={reveal} className="mt-6">
                  <SubLabel>{data.optionName}</SubLabel>
                  <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={data.optionName}>
                    {data.variants.map((v) => (
                      <button key={v.id} type="button" role="radio" aria-checked={v.id === variant?.id} onClick={() => pick(v)}
                        className={`px-5 py-2.5 text-[12px] tracking-[0.16em] border transition-colors duration-500 ${v.id === variant?.id ? 'border-[#15091C] bg-[#15091C] text-white' : 'border-[#15091C]/20 hover:border-[#15091C]'} ${!v.available ? 'line-through opacity-50' : ''}`}>
                        {v.title}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              <motion.div variants={reveal} ref={addRef} className="mt-5 flex items-stretch gap-3">
                <button type="button" onClick={add} disabled={soldOut}
                  className="relative flex-1 overflow-hidden group bg-[#15091C] text-white py-4 md:py-[18px] disabled:opacity-50 disabled:cursor-not-allowed">
                  {!soldOut && <span className="absolute inset-0 bg-[#C8A97E] translate-y-full group-hover:translate-y-0 transition-transform duration-[600ms] ease-luxe" />}
                  <span className="relative z-10 text-[11px] uppercase tracking-[0.34em] group-hover:text-[#15091C] transition-colors duration-500">
                    {soldOut ? 'Sold out' : 'Add to cart'}
                  </span>
                </button>
                <div className="flex items-center border border-[#15091C]/20" role="group" aria-label="Quantity">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-11 h-full text-xl font-light hover:text-[#8a6d43] transition-colors">&minus;</button>
                  <span className="w-7 text-center text-sm tabular-nums" aria-live="polite">{qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(10, q + 1))} className="w-11 h-full text-xl font-light hover:text-[#8a6d43] transition-colors">+</button>
                </div>
              </motion.div>

              <motion.div variants={reveal} className="mt-3">
                <button type="button" onClick={buyNow} disabled={soldOut || buying}
                  className="w-full border border-[#15091C] text-[#15091C] py-4 md:py-[18px] text-[11px] uppercase tracking-[0.34em] hover:bg-[#15091C] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-500">
                  {buying ? 'Taking you to checkout' : 'Buy now'}
                </button>
                {buyErr && <p role="alert" className="text-[12px] text-[#a4452c] mt-2">{buyErr}</p>}
              </motion.div>

              {!soldOut && (
                <motion.p variants={reveal} className="mt-3 text-center text-[12.5px] text-[#15091C]/70" aria-live="polite">
                  {toFreeShip < 0 ? 'This order ships free' : `Add ${money(toFreeShip + 1)} more for free shipping`}
                </motion.p>
              )}

              <motion.div variants={reveal}><DeliveryChecker /></motion.div>

              <motion.ul variants={reveal} className="mt-5 grid grid-cols-3 gap-2.5">
                {TRUST.map((t) => (
                  <li key={t.title} className="flex flex-col items-center text-center border border-[#15091C]/10 px-2 py-3.5">
                    <Icon name={t.icon} size={28} />
                    <span className="block text-[10.5px] uppercase tracking-[0.14em] text-[#15091C] mt-2">{t.title}</span>
                    <span className="block text-[11px] font-light text-[#15091C]/55 mt-0.5 leading-snug">{t.text}</span>
                  </li>
                ))}
              </motion.ul>

              <OffersSection offers={offers} selected={offer} onSelect={(c) => { setOffer(c); setOfferMsg(null); }} message={offerMsg} />

              <motion.div variants={reveal} className="mt-8 border-t border-[#15091C]/10">
                {hasInfoTab && <Accordion title="Product info" open={open === 'info'} onToggle={() => toggle('info')}><InfoTab data={data} variant={variant} /></Accordion>}
                {(noteTiers.length > 0 || data.scores) && <Accordion title="Notes" open={open === 'notes'} onToggle={() => toggle('notes')}><NotesInfoTab tiers={noteTiers} scores={data.scores} /></Accordion>}
                {data.keyFeatures && <Accordion title="Key features" open={open === 'features'} onToggle={() => toggle('features')}><KeyFeaturesTab data={data} /></Accordion>}
                {hasSeason && <Accordion title="Season & occasion" open={open === 'season'} onToggle={() => toggle('season')}><SeasonTab data={data} /></Accordion>}
                <Accordion title="How to use" open={open === 'use'} onToggle={() => toggle('use')}><HowToTab data={data} /></Accordion>
                {hasAdditional && <Accordion title="Additional information" open={open === 'add'} onToggle={() => toggle('add')}><AdditionalTab data={data} variant={variant} /></Accordion>}
                {content?.why?.length > 0 && <Accordion title="Why choose us" open={open === 'why'} onToggle={() => toggle('why')}><WhyChooseTab items={content.why} /></Accordion>}
                <Accordion title="About our products" open={open === 'about'} onToggle={() => toggle('about')}><AboutTab items={content?.about?.length ? content.about : undefined} /></Accordion>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {/* infographics on phones/tablets come after the buy box */}
        <div className="max-w-[1400px] mx-auto px-5 md:px-12 lg:hidden">
          <Infographics items={data.infographics} className="mt-8" />
        </div>
      </section>

      {data.bundle.length > 0 && <Bundle data={data} variant={variant} imageUrl={(variant?.image || images[0]?.url) ?? null} />}

      <DifferentSection compare={compare} />

      <ReelsSection reels={reels} productTitle={data.title} price={price} soldOut={soldOut} onAdd={add} />

      {faq}

      <Reviews data={data} />

      {recommendations.length > 0 && (
        <section className="bg-white border-t border-[#15091C]/5 py-12 md:py-24">
          <div className="max-w-[1500px] mx-auto flex flex-col">
            <h2 className="font-serif text-4xl sm:text-5xl md:text-7xl leading-[1] tracking-tight px-5 md:px-12 mb-7 md:mb-12">You may also like</h2>
            <div className="flex md:grid md:grid-cols-4 gap-x-4 md:gap-x-8 overflow-x-auto md:overflow-visible overscroll-x-contain snap-x snap-mandatory scroll-pl-5 hide-scrollbar px-5 md:px-12 pb-2">
              {recommendations.slice(0, 4).map((r) => (
                <Link key={r.id} href={`/products/${r.handle}`} className="group shrink-0 snap-start w-[62vw] sm:w-[40vw] md:w-auto">
                  <div className="relative aspect-[4/5] bg-[#F3EFF5] overflow-hidden mb-4 md:mb-5">
                    {r.image && <Image src={r.image} alt={r.title} fill sizes="(max-width: 768px) 62vw, 25vw" className="object-cover mix-blend-multiply transition-all duration-[1.4s] ease-luxe md:group-hover:opacity-0 md:group-hover:scale-105" />}
                    {r.image2 && <Image src={r.image2} alt="" fill sizes="25vw" className="hidden md:block object-cover mix-blend-multiply absolute inset-0 opacity-0 scale-110 md:group-hover:opacity-100 md:group-hover:scale-100 transition-all duration-[1.6s] ease-luxe" />}
                  </div>
                  <h3 className="font-serif text-xl md:text-2xl text-center text-[#15091C] group-hover:text-[#8a6d43] transition-colors duration-500 line-clamp-1">{r.title}</h3>
                  <p className="text-center text-[12px] tracking-[0.16em] text-[#15091C]/60 mt-1.5">
                    {money(r.price)}{r.compareAt > r.price && <s className="ml-2 text-[#15091C]/35">{money(r.compareAt)}</s>}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <CornerVideo video={corner} productTitle={data.title} soldOut={soldOut} onAdd={add} />

      {/* mobile sticky buy bar */}
      <AnimatePresence>
        {showBar && (
          <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ duration: 0.5, ease }}
            className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#F9F7FA]/95 backdrop-blur-xl border-t border-[#15091C]/10 px-4 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-serif text-lg leading-tight truncate">{data.title}</p>
                <p className="text-[12px] tracking-[0.14em] text-[#15091C]/70">{money(price)}</p>
              </div>
              <button type="button" onClick={add} disabled={soldOut} className="shrink-0 border border-[#15091C] text-[#15091C] text-[10px] uppercase tracking-[0.18em] px-3 py-4 disabled:opacity-50">
                {soldOut ? 'Sold out' : 'Add to cart'}
              </button>
              {!soldOut && (
                <button type="button" onClick={buyNow} disabled={buying} className="shrink-0 bg-[#15091C] border border-[#15091C] text-white text-[10px] uppercase tracking-[0.18em] px-4 py-4 disabled:opacity-50">
                  {buying ? 'Wait' : 'Buy now'}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
