"use client";
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';

const ease = [0.16, 1, 0.3, 1];
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const money = (n) => `\u20B9${inr.format(Math.round(n))}`;
const fadeUp = { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0, transition: { duration: 1.2, ease } } };
const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.14 } } };

/* ---------- small pieces ---------- */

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

const Check = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#8a6d43" strokeWidth="1.3" aria-hidden="true"><path d="M2 6.3l2.5 2.5L10 3.2" /></svg>
);

function Accordion({ title, open, onToggle, children }) {
  return (
    <div className="border-b border-[#15091C]/10">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-center justify-between gap-6 py-5 text-left group">
        <span className="text-[11px] uppercase tracking-[0.28em] text-[#15091C] group-hover:text-[#8a6d43] transition-colors duration-500">{title}</span>
        <span className="relative w-3.5 h-3.5 shrink-0" aria-hidden="true">
          <span className="absolute inset-x-0 top-1/2 h-px bg-[#15091C]" />
          <span className={`absolute inset-y-0 left-1/2 w-px bg-[#15091C] transition-opacity duration-500 ${open ? 'opacity-0' : 'opacity-100'}`} />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.6, ease }} className="overflow-hidden">
            <div className="pb-7 text-[14px] font-light text-[#15091C]/70 leading-[1.95]">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function BulletList({ text }) {
  const lines = String(text).split('\n').map((l) => l.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean);
  return (
    <ul className="space-y-3">
      {lines.map((l, i) => (
        <li key={i} className="flex items-start gap-4">
          <span className="w-1 h-1 rotate-45 bg-[#C8A97E] mt-[0.8em] shrink-0" />
          <span>{l}</span>
        </li>
      ))}
    </ul>
  );
}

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
    <div className="flex flex-col-reverse md:flex-row gap-4 md:gap-5">
      {n > 1 && (
        <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto md:max-h-[640px] hide-scrollbar md:w-[84px] shrink-0" role="tablist" aria-label="Product images">
          {images.map((im, i) => (
            <button key={im.url} type="button" role="tab" aria-selected={i === active} aria-label={`Show image ${i + 1}`} onClick={() => setActive(i)}
              className={`relative shrink-0 w-[68px] h-[84px] md:w-[84px] md:h-[104px] bg-[#F3EFF5] overflow-hidden transition-opacity duration-500 ${i === active ? 'ring-1 ring-[#C8A97E] opacity-100' : 'opacity-55 hover:opacity-100'}`}>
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
          <motion.div key={img.url} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} className="absolute inset-0"
            style={{ transform: zoom ? 'scale(1.9)' : 'scale(1)', transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : 'center', transition: 'transform 0.5s cubic-bezier(0.16,1,0.3,1)' }}>
            <Image src={img.url} alt={img.alt || title} fill priority sizes="(max-width: 768px) 100vw, 46vw" className="object-cover mix-blend-multiply" />
          </motion.div>
        </AnimatePresence>
        {n > 1 && (
          <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2 md:hidden pointer-events-none">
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
                <button type="button" aria-label="Previous image" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-4 md:left-10 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
                  <svg width="12" height="20" viewBox="0 0 12 20" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M10 1L2 10l8 9" /></svg>
                </button>
                <button type="button" aria-label="Next image" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-4 md:right-10 top-1/2 -translate-y-1/2 text-white/60 hover:text-white p-3">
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

/* ---------- offers ---------- */

function Offers({ offers }) {
  const [copied, setCopied] = useState('');
  if (!offers?.length) return null;
  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); } catch (e) {}
    setCopied(code);
    setTimeout(() => setCopied(''), 2000);
  };
  return (
    <div className="mt-8">
      <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/60 mb-3">Available offers</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {offers.map((o) => (
          <button key={o.code} type="button" onClick={() => copy(o.code)} className="group text-left border border-dashed border-[#C8A97E]/70 bg-[#C8A97E]/[0.07] hover:bg-[#C8A97E]/15 px-4 py-3.5 transition-colors duration-500">
            <span className="flex items-center justify-between gap-3">
              <span className="text-[12px] tracking-[0.22em] text-[#15091C] uppercase">{o.code}</span>
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#8a6d43]" aria-live="polite">{copied === o.code ? 'Copied' : 'Copy'}</span>
            </span>
            {o.description && <span className="block text-[12px] font-light text-[#15091C]/65 mt-1.5">{o.description}</span>}
          </button>
        ))}
      </div>
      <p className="text-[11px] font-light text-[#15091C]/50 mt-3">Paste the code in your cart before checkout.</p>
    </div>
  );
}

/* ---------- frequently bought together ---------- */

function Bundle({ data, variant, qtyPrice, imageUrl }) {
  const { addToCart } = useCart();
  const items = useMemo(() => [
    { key: 'self', title: data.title, image: imageUrl, price: variant?.price || data.fallbackPrice, compareAt: variant?.compareAt, variantId: variant?.id, available: !!variant, self: true },
    ...data.bundle.map((b) => ({ key: b.id, title: b.title, image: b.image, price: b.price, compareAt: b.compareAt, variantId: b.variantId, available: b.available, handle: b.handle })),
  ], [data, variant, imageUrl]);
  const [on, setOn] = useState(() => new Set(['self', ...data.bundle.map((b) => b.id)]));
  const chosen = items.filter((i) => on.has(i.key) && i.available);
  const total = chosen.reduce((t, i) => t + i.price, 0);

  const toggle = (k) => setOn((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const addAll = () => chosen.forEach((i) => addToCart({ id: i.variantId, title: i.title, image: i.image, price: i.price }, 1));

  return (
    <section className="bg-white border-y border-[#15091C]/5 py-20 md:py-28">
      <div className="max-w-[1100px] mx-auto px-6 md:px-12">
        <h2 className="font-serif text-4xl md:text-6xl leading-[1] tracking-tight text-[#15091C] mb-12 md:mb-16">Frequently bought together</h2>
        <div className="flex flex-col md:flex-row md:items-stretch gap-6 md:gap-4">
          {items.map((i, idx) => (
            <div key={i.key} className="flex md:flex-1 items-center md:items-stretch gap-4 md:gap-4">
              <div className={`relative flex-1 border ${on.has(i.key) ? 'border-[#C8A97E]' : 'border-[#15091C]/10'} bg-[#F9F7FA] p-4 transition-colors duration-500`}>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input type="checkbox" checked={on.has(i.key) && i.available} disabled={i.self || !i.available} onChange={() => toggle(i.key)} className="mt-1 accent-[#8a6d43]" />
                  <span className="min-w-0">
                    <span className="relative block w-full aspect-square bg-[#F3EFF5] mb-3 overflow-hidden">
                      {i.image && <Image src={i.image} alt={i.title} fill sizes="200px" className="object-cover mix-blend-multiply" />}
                    </span>
                    <span className="block font-serif text-xl leading-tight text-[#15091C] line-clamp-2">{i.title}</span>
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
        <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-t border-[#15091C]/10 pt-8">
          <p className="text-[11px] uppercase tracking-[0.3em] text-[#15091C]/60">Total <span className="ml-3 font-sans text-2xl tracking-wide text-[#15091C]">{money(total)}</span></p>
          <button type="button" onClick={addAll} disabled={!chosen.length} className="bg-[#15091C] text-white text-[11px] uppercase tracking-[0.34em] px-10 py-5 hover:bg-[#C8A97E] hover:text-[#15091C] disabled:opacity-40 transition-colors duration-700">
            Add {chosen.length} to cart
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- reviews ---------- */

function Reviews({ data }) {
  const [shown, setShown] = useState(6);
  const { rating, reviews } = data;
  if (!rating) return null;
  const fmt = (d) => { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  return (
    <section id="reviews" className="bg-[#F9F7FA] py-24 md:py-36 border-t border-[#15091C]/5">
      <div className="max-w-[1200px] mx-auto px-6 md:px-12">
        <h2 className="font-serif text-5xl md:text-7xl leading-[1] tracking-tight text-[#15091C] mb-14 md:mb-20">Customer reviews</h2>
        <div className="grid lg:grid-cols-[320px_1fr] gap-14 lg:gap-24">
          <div>
            <p className="font-serif text-7xl text-[#15091C] leading-none">{rating.avg.toFixed(1)}</p>
            <div className="mt-4"><Stars value={rating.avg} size={18} /></div>
            <p className="text-[12px] tracking-[0.14em] text-[#15091C]/60 mt-3">Based on {rating.count} review{rating.count > 1 ? 's' : ''}</p>
            <div className="mt-8 space-y-3">
              {rating.dist.map((d) => (
                <div key={d.stars} className="flex items-center gap-3 text-[12px] text-[#15091C]/70">
                  <span className="w-3">{d.stars}</span>
                  <div className="flex-1 h-[3px] bg-[#15091C]/10"><div className="h-full bg-[#C8A97E]" style={{ width: `${(d.count / rating.count) * 100}%` }} /></div>
                  <span className="w-6 text-right">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="grid md:grid-cols-2 gap-x-10 gap-y-12">
              {reviews.slice(0, shown).map((r, i) => (
                <article key={i} className="border-t border-[#15091C]/10 pt-6">
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <Stars value={r.rating} size={13} />
                    {r.date && <time className="text-[11px] tracking-[0.12em] text-[#15091C]/45" dateTime={r.date}>{fmt(r.date)}</time>}
                  </div>
                  {r.title && <h3 className="font-serif text-2xl leading-snug text-[#15091C] mb-2">{r.title}</h3>}
                  {r.body && <p className="text-[14px] font-light text-[#15091C]/70 leading-[1.9]">{r.body}</p>}
                  <p className="mt-4 text-[11px] uppercase tracking-[0.22em] text-[#15091C]/55">
                    {r.name}{r.verified && <span className="ml-3 text-[#8a6d43]">Verified purchase</span>}
                  </p>
                </article>
              ))}
            </div>
            {shown < reviews.length && (
              <button type="button" onClick={() => setShown((s) => s + 6)} className="mt-14 border border-[#15091C] text-[#15091C] text-[10px] uppercase tracking-[0.34em] px-10 py-4 hover:bg-[#15091C] hover:text-white transition-colors duration-500">
                Show more reviews
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- main ---------- */

export default function ProductView({ data, offers = [], recommendations = [] }) {
  const { addToCart } = useCart();
  const firstAvail = data.variants.find((v) => v.available) || data.variants[0] || null;
  const [variantId, setVariantId] = useState(firstAvail?.id);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState('info');
  const [showBar, setShowBar] = useState(false);
  const addRef = useRef(null);

  const variant = data.variants.find((v) => v.id === variantId) || firstAvail;
  const price = variant?.price ?? data.fallbackPrice;
  const compareAt = variant?.compareAt && variant.compareAt > price ? variant.compareAt : null;
  const off = compareAt ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
  const soldOut = !variant || !variant.available;
  const images = data.images;
  const label = data.hasOptions && variant && variant.title !== 'Default Title' ? `${data.title} (${variant.title})` : data.title;

  // choosing a size jumps the gallery to that variant's photo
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

  const add = () => variant && !soldOut && addToCart({ id: variant.id, title: label, image: (variant.image || images[0]?.url) ?? null, price }, qty);
  const toggle = (k) => setOpen((o) => (o === k ? '' : k));
  const hasNotes = data.notes.top || data.notes.heart || data.notes.base;

  return (
    <div className="bg-[#F9F7FA] text-[#15091C]">

      {/* PURCHASE */}
      <section className="pt-[110px] md:pt-[150px] pb-20 md:pb-28">
        <div className="max-w-[1400px] mx-auto px-5 md:px-12 grid lg:grid-cols-[1.08fr_1fr] gap-10 lg:gap-20 items-start">
          <Gallery images={images} active={active} setActive={setActive} title={data.title} />

          <div className="lg:sticky lg:top-28">
            <motion.div initial="hidden" animate="visible" variants={stagger}>
              <motion.h1 variants={fadeUp} className="font-serif text-4xl md:text-6xl leading-[1.02] tracking-tight">{data.title}</motion.h1>
              {data.subtitle && <motion.p variants={fadeUp} className="mt-4 text-[15px] font-light text-[#15091C]/65 leading-[1.8] max-w-lg">{data.subtitle}</motion.p>}

              {data.rating && (
                <motion.a variants={fadeUp} href="#reviews" className="mt-5 inline-flex items-center gap-3 group">
                  <Stars value={data.rating.avg} />
                  <span className="text-[12px] tracking-[0.12em] text-[#15091C]/70 group-hover:text-[#8a6d43] transition-colors">{data.rating.avg.toFixed(1)} ({data.rating.count})</span>
                </motion.a>
              )}

              <motion.div variants={fadeUp} className="mt-7 flex items-baseline gap-4 flex-wrap">
                <span className="font-sans text-3xl tracking-wide">{money(price)}</span>
                {compareAt && <s className="text-lg text-[#15091C]/40">{money(compareAt)}</s>}
                {off > 0 && <span className="text-[10px] uppercase tracking-[0.24em] bg-[#C8A97E]/20 text-[#6d5530] px-3 py-1.5">{off}% off</span>}
              </motion.div>

              {data.hasOptions && (
                <motion.div variants={fadeUp} className="mt-8">
                  <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/60 mb-3">{data.optionName}</p>
                  <div className="flex flex-wrap gap-3" role="radiogroup" aria-label={data.optionName}>
                    {data.variants.map((v) => (
                      <button key={v.id} type="button" role="radio" aria-checked={v.id === variant?.id} onClick={() => pick(v)}
                        className={`px-6 py-3 text-[12px] tracking-[0.16em] border transition-colors duration-500 ${v.id === variant?.id ? 'border-[#15091C] bg-[#15091C] text-white' : 'border-[#15091C]/20 hover:border-[#15091C]'} ${!v.available ? 'line-through opacity-50' : ''}`}>
                        {v.title}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              <motion.div variants={fadeUp} ref={addRef} className="mt-8 flex items-stretch gap-4">
                <div className="flex items-center border border-[#15091C]/20">
                  <button type="button" aria-label="Decrease quantity" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-12 h-full text-xl font-light hover:text-[#8a6d43] transition-colors">&minus;</button>
                  <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">{qty}</span>
                  <button type="button" aria-label="Increase quantity" onClick={() => setQty((q) => Math.min(10, q + 1))} className="w-12 h-full text-xl font-light hover:text-[#8a6d43] transition-colors">+</button>
                </div>
                <button type="button" onClick={add} disabled={soldOut}
                  className="relative flex-1 overflow-hidden group bg-[#15091C] text-white py-5 disabled:opacity-50 disabled:cursor-not-allowed">
                  {!soldOut && <span className="absolute inset-0 bg-[#C8A97E] translate-y-full group-hover:translate-y-0 transition-transform duration-[600ms] ease-luxe" />}
                  <span className="relative z-10 text-[11px] uppercase tracking-[0.36em] group-hover:text-[#15091C] transition-colors duration-500">
                    {soldOut ? 'Sold out' : `Add to cart \u00B7 ${money(price * qty)}`}
                  </span>
                </button>
              </motion.div>

              <motion.ul variants={fadeUp} className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[['Free shipping', 'above \u20B91000'], ['4\u20139 days', 'delivery in India'], ['7-day returns', 'unused, sealed']].map(([a, b]) => (
                  <li key={a} className="border border-[#15091C]/10 px-2 py-3">
                    <span className="block text-[11px] uppercase tracking-[0.16em] text-[#15091C]">{a}</span>
                    <span className="block text-[11px] font-light text-[#15091C]/55 mt-1">{b}</span>
                  </li>
                ))}
              </motion.ul>

              {(data.helpsWith.length > 0 || data.worksBestFor) && (
                <motion.div variants={fadeUp} className="mt-9 border border-[#15091C]/10 bg-white p-6 grid sm:grid-cols-2 gap-6">
                  {data.helpsWith.length > 0 && (
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/60 mb-3">Helps with</p>
                      <ul className="space-y-2">
                        {data.helpsWith.map((h) => <li key={h} className="flex items-center gap-2.5 text-[13px] font-light text-[#15091C]/80"><Check />{h}</li>)}
                      </ul>
                    </div>
                  )}
                  {data.worksBestFor && (
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/60 mb-3">Works best for</p>
                      <p className="text-[13px] font-light text-[#15091C]/80 leading-[1.7]">{data.worksBestFor}</p>
                    </div>
                  )}
                </motion.div>
              )}

              {data.badges.length > 0 && (
                <motion.div variants={fadeUp} className="mt-6 flex flex-wrap gap-2.5">
                  {data.badges.map((b) => <span key={b} className="text-[10px] uppercase tracking-[0.22em] border border-[#C8A97E]/60 text-[#6d5530] px-3.5 py-2">{b}</span>)}
                </motion.div>
              )}

              <Offers offers={offers} />

              <motion.div variants={fadeUp} className="mt-10 border-t border-[#15091C]/10">
                {(data.descriptionHtml || data.description) && (
                  <Accordion title="Product info" open={open === 'info'} onToggle={() => toggle('info')}>
                    {data.descriptionHtml ? <div className="policy-prose" dangerouslySetInnerHTML={{ __html: data.descriptionHtml }} /> : <p>{data.description}</p>}
                  </Accordion>
                )}
                {data.keyBenefits && <Accordion title="Key benefits" open={open === 'benefits'} onToggle={() => toggle('benefits')}><BulletList text={data.keyBenefits} /></Accordion>}
                {data.keyFeatures && <Accordion title="Key features" open={open === 'features'} onToggle={() => toggle('features')}><BulletList text={data.keyFeatures} /></Accordion>}
                {hasNotes && (
                  <Accordion title="Fragrance notes" open={open === 'notes'} onToggle={() => toggle('notes')}>
                    <dl className="grid grid-cols-[84px_1fr] gap-y-5">
                      {data.notes.top && (<><dt className="text-[10px] uppercase tracking-[0.26em] text-[#8a6d43] pt-1">Top</dt><dd>{data.notes.top}</dd></>)}
                      {data.notes.heart && (<><dt className="text-[10px] uppercase tracking-[0.26em] text-[#8a6d43] pt-1">Heart</dt><dd>{data.notes.heart}</dd></>)}
                      {data.notes.base && (<><dt className="text-[10px] uppercase tracking-[0.26em] text-[#8a6d43] pt-1">Base</dt><dd>{data.notes.base}</dd></>)}
                    </dl>
                  </Accordion>
                )}
                {data.howToUse && <Accordion title="How to use" open={open === 'use'} onToggle={() => toggle('use')}><BulletList text={data.howToUse} /></Accordion>}
                {(data.fullIngredients || data.ingredients) && (
                  <Accordion title="Full ingredients" open={open === 'ing'} onToggle={() => toggle('ing')}>
                    <p className="whitespace-pre-wrap leading-[2]">{data.fullIngredients || data.ingredients}</p>
                  </Accordion>
                )}
                <a href="#faq" className="flex items-center justify-between py-5 border-b border-[#15091C]/10 group">
                  <span className="text-[11px] uppercase tracking-[0.28em] group-hover:text-[#8a6d43] transition-colors duration-500">FAQs</span>
                  <span className="w-8 h-px bg-[#C8A97E] group-hover:w-14 transition-all duration-700" />
                </a>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {data.bundle.length > 0 && <Bundle data={data} variant={variant} imageUrl={(variant?.image || images[0]?.url) ?? null} />}

      {/* HOW IT WEARS: owner-supplied scores */}
      {data.scores && (
        <section className="py-24 md:py-36 bg-[#F9F7FA]">
          <div className="max-w-[1000px] mx-auto px-6 md:px-12">
            <motion.h2 initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp} className="font-serif text-5xl md:text-7xl leading-[1] tracking-tight mb-14 md:mb-20">How it wears</motion.h2>
            <div className="grid md:grid-cols-3 gap-6 md:gap-8">
              {[['Longevity', data.scores.longevity], ['Projection', data.scores.projection], ['Intensity', data.scores.intensity]].filter(([, v]) => v).map(([name, v]) => (
                <div key={name} className="bg-white border border-[#15091C]/8 p-8">
                  <p className="font-serif text-6xl leading-none">{v}<span className="text-2xl text-[#15091C]/40">/10</span></p>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-[#15091C]/70 mt-5">{name}</p>
                  <div className="mt-5 flex gap-1" aria-hidden="true">
                    {Array.from({ length: 10 }).map((_, i) => <span key={i} className={`h-[3px] flex-1 ${i < v ? 'bg-[#C8A97E]' : 'bg-[#15091C]/10'}`} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* THE ARCHITECTURE */}
      {data.notes.top && (
        <section className="py-24 md:py-48 bg-[#15091C] text-white relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[600px] md:h-[800px] bg-[#C8A97E]/5 blur-[200px] rounded-full pointer-events-none" />
          <div className="max-w-[1200px] mx-auto px-6 md:px-12 relative z-10">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-100px' }} variants={stagger} className="text-center mb-24 md:mb-40">
              <motion.h2 variants={fadeUp} className="text-5xl md:text-[5rem] lg:text-[6rem] font-serif tracking-tight leading-[1]">The architecture</motion.h2>
            </motion.div>
            <div className="relative">
              <div className="absolute left-[23px] md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-[#C8A97E]/30 to-transparent md:-translate-x-1/2" />
              <div className="space-y-20 md:space-y-40 relative">
                {[
                  { phase: 'The Opening', notes: data.notes.top, time: '0 - 15 Minutes', desc: 'The initial, fleeting impression that hooks the senses. Vibrant and immediate.', left: false },
                  { phase: 'The Core', notes: data.notes.heart, time: '15 Min - 4 Hours', desc: 'The true personality of the fragrance emerges as it warms with your pulse.', left: true },
                  { phase: 'The Memory', notes: data.notes.base, time: '4 - 12+ Hours', desc: 'Deep, resinous notes that linger intimately on the skin, leaving a lasting trail.', left: false },
                ].filter((p) => p.notes).map((item) => (
                  <motion.div key={item.phase} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }} variants={fadeUp}
                    className={`flex flex-col md:flex-row items-start md:items-center gap-8 md:gap-32 w-full ${item.left ? 'md:flex-row-reverse text-left md:text-right' : 'text-left'}`}>
                    <div className="w-full md:w-1/2 pl-14 md:pl-0">
                      <span className="text-[10px] uppercase tracking-[0.34em] text-[#C8A97E]/80 block mb-4">{item.time}</span>
                      <h3 className="text-4xl md:text-6xl font-serif text-white mb-5 tracking-tight leading-[1]">{item.phase}</h3>
                      <h4 className="text-[11px] tracking-[0.2em] uppercase text-white/70 mb-5">{item.notes}</h4>
                      <p className="text-[14px] font-light text-white/55 max-w-sm md:mx-auto md:mr-0 leading-[1.9]">{item.desc}</p>
                    </div>
                    <div className="absolute left-0 md:left-1/2 md:-translate-x-1/2 w-12 h-12 md:w-14 md:h-14 rounded-full border border-[#C8A97E]/20 bg-[#15091C] flex items-center justify-center z-10">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#C8A97E] opacity-70" />
                    </div>
                    <div className="hidden md:block w-1/2" />
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* THE RITUAL */}
      <section className="bg-[#F9F7FA] border-t border-[#15091C]/5">
        <div className="flex flex-col lg:flex-row min-h-[80vh]">
          <div className="w-full lg:w-1/2 relative min-h-[45vh] lg:min-h-full overflow-hidden bg-[#15091C]">
            <Image src="/howtooapply.webp" alt="Applying a perfume oil to the wrist" fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover transition-transform duration-[10s] hover:scale-105" />
          </div>
          <div className="w-full lg:w-1/2 p-8 md:p-20 lg:p-28 flex flex-col justify-center">
            <motion.div initial="hidden" whileInView="visible" viewport={{ once: true }} variants={stagger} className="max-w-md mx-auto lg:mx-0">
              <motion.h2 variants={fadeUp} className="text-5xl md:text-6xl lg:text-[5.5rem] font-serif mb-14 md:mb-20 tracking-tight leading-[1]">The art of the oil</motion.h2>
              <div className="space-y-12 md:space-y-16">
                {[
                  { title: 'The pulse', desc: 'Swipe the glass applicator gently across your pulse points: inner wrists, nape of the neck, behind earlobes.' },
                  { title: 'The rest', desc: 'Allow the oil to settle. Resist rubbing your wrists together, as this bruises the delicate top notes.' },
                  { title: 'The evolution', desc: 'Unlike alcohol-based sprays, our oils need body warmth to bloom, revealing new dimensions hour after hour.' },
                ].map((item) => (
                  <motion.div key={item.title} variants={fadeUp} className="border-l border-[#15091C]/10 pl-6 hover:border-[#C8A97E]/60 transition-colors duration-1000">
                    <h4 className="text-[11px] uppercase tracking-[0.3em] text-[#15091C]/80 mb-3">{item.title}</h4>
                    <p className="text-[14px] font-light text-[#15091C]/60 leading-[2] max-w-xs">{item.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <Reviews data={data} />

      {/* YOU MAY ALSO LIKE */}
      {recommendations.length > 0 && (
        <section className="bg-white border-t border-[#15091C]/5 py-24 md:py-36">
          <div className="max-w-[1500px] mx-auto">
            <h2 className="font-serif text-5xl md:text-7xl leading-[1] tracking-tight px-6 md:px-12 mb-14 md:mb-20">You may also like</h2>
            <div className="flex md:grid md:grid-cols-4 gap-x-6 md:gap-x-8 overflow-x-auto md:overflow-visible snap-x snap-mandatory hide-scrollbar px-6 md:px-12 pb-4">
              {recommendations.slice(0, 4).map((r) => (
                <Link key={r.id} href={`/products/${r.handle}`} className="group shrink-0 snap-center w-[68vw] sm:w-[40vw] md:w-auto">
                  <div className="relative aspect-[4/5] bg-[#F3EFF5] overflow-hidden mb-6">
                    {r.image && <Image src={r.image} alt={r.title} fill sizes="(max-width: 768px) 68vw, 25vw" className="object-cover mix-blend-multiply transition-all duration-[1.4s] ease-luxe md:group-hover:opacity-0 md:group-hover:scale-105" />}
                    {r.image2 && <Image src={r.image2} alt="" fill sizes="25vw" className="hidden md:block object-cover mix-blend-multiply absolute inset-0 opacity-0 scale-110 md:group-hover:opacity-100 md:group-hover:scale-100 transition-all duration-[1.6s] ease-luxe" />}
                  </div>
                  <h3 className="font-serif text-2xl text-center text-[#15091C] group-hover:text-[#8a6d43] transition-colors duration-500 line-clamp-1">{r.title}</h3>
                  <p className="text-center text-[12px] tracking-[0.16em] text-[#15091C]/60 mt-2">
                    {money(r.price)}{r.compareAt > r.price && <s className="ml-2 text-[#15091C]/35">{money(r.compareAt)}</s>}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* mobile sticky buy bar */}
      <AnimatePresence>
        {showBar && (
          <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ duration: 0.5, ease }}
            className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#F9F7FA]/95 backdrop-blur-xl border-t border-[#15091C]/10 px-4 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <div className="flex items-center gap-4">
              <div className="min-w-0">
                <p className="font-serif text-lg leading-tight truncate">{data.title}</p>
                <p className="text-[12px] tracking-[0.14em] text-[#15091C]/70">{money(price)}</p>
              </div>
              <button type="button" onClick={add} disabled={soldOut} className="ml-auto bg-[#15091C] text-white text-[11px] uppercase tracking-[0.3em] px-8 py-4 disabled:opacity-50">
                {soldOut ? 'Sold out' : 'Add to cart'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
