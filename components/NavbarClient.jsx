"use client";
import { useState, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { getMenu, getDiscountOffers, searchPredictive, getMegaMenuFeatures, MENU_HANDLE } from '../lib/shopify';
import { FALLBACK_MENU, toAppPath, isExternal } from '../lib/links';
import { fitCount } from '../lib/navFit';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const ease = [0.16, 1, 0.3, 1];

// Header colour on inner pages: 'light' (pearl, matches product/collection pages) or 'dark' (plum)
const INNER_TONE = 'light';

/* ---------- icons ---------- */
const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round' };
const SearchIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>);
const UserIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><circle cx="12" cy="8.5" r="3.8" /><path d="M4.5 20c.9-3.6 3.9-5.5 7.5-5.5s6.6 1.9 7.5 5.5" /></svg>);
const BagIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...stroke} aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6.5a3 3 0 016 0V8" /></svg>);

/* ---------- Shopify menu that refreshes itself ---------- */
function useLiveMenu(initial) {
  const [menu, setMenu] = useState(initial?.length ? initial : FALLBACK_MENU);
  useEffect(() => {
    let alive = true;
    let last = 0;
    const refresh = async () => {
      if (Date.now() - last < 30000) return; // at most every 30s
      last = Date.now();
      try {
        const fresh = await getMenu(MENU_HANDLE, 0);
        if (alive && fresh?.length) setMenu((prev) => (JSON.stringify(prev) === JSON.stringify(fresh) ? prev : fresh));
      } catch (e) {}
    };
    refresh();
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    const t = setInterval(refresh, 5 * 60 * 1000);
    return () => { alive = false; document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('focus', refresh); clearInterval(t); };
  }, []);
  return menu;
}

/* ---------- rotating announcement (offers come from Shopify) ---------- */
function Announcement({ visible }) {
  const [offers, setOffers] = useState([]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => { getDiscountOffers().then(setOffers).catch(() => {}); }, []);

  const messages = useMemo(
    () => ['Complimentary shipping on orders above \u20B91000', ...offers.map((o) => `Use code ${o.code}${o.description ? `: ${o.description}` : ''}`)],
    [offers]
  );

  useEffect(() => {
    if (messages.length < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % messages.length), 4500);
    return () => clearInterval(t);
  }, [messages.length, paused]);

  const n = messages.length;
  const go = (d) => setI((x) => (x + d + n) % n);
  const arrow = 'shrink-0 p-2 text-[#D9BE94]/80 hover:text-white transition-colors';

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-live="polite"
      className={`w-full bg-[#15091C] text-[#D9BE94] text-[10px] md:text-[11px] tracking-[0.22em] uppercase text-center font-light overflow-hidden transition-all duration-500 flex items-center justify-center gap-2 md:gap-8 px-2 ${visible ? 'h-9 md:h-10 opacity-100' : 'h-0 opacity-0'}`}>
      {n > 1 && (
        <button type="button" onClick={() => go(-1)} aria-label="Previous message" className={arrow}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M7 1L1 7l6 6" /></svg>
        </button>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.45 }} className="truncate max-w-[calc(100vw-5.5rem)] md:max-w-none">
          {messages[i % n]}
        </motion.span>
      </AnimatePresence>
      {n > 1 && (
        <button type="button" onClick={() => go(1)} aria-label="Next message" className={arrow}>
          <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M1 1l6 6-6 6" /></svg>
        </button>
      )}
    </div>
  );
}

/* ---------- search overlay ---------- */
function SearchOverlay({ open, onClose, quickLinks }) {
  const router = useRouter();
  const [term, setTerm] = useState('');
  const [res, setRes] = useState({ products: [], collections: [] });
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); window.__lenis?.start(); };
  }, [open, onClose]);

  useEffect(() => {
    const q = term.trim();
    if (q.length < 2) { setRes({ products: [], collections: [] }); setLoading(false); return; }
    setLoading(true);
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        const r = await searchPredictive(q);
        if (id === reqId.current) setRes(r);
      } catch (e) {}
      if (id === reqId.current) setLoading(false);
    }, 250);
    return () => clearTimeout(t);
  }, [term]);

  const submit = (e) => {
    e.preventDefault();
    const q = term.trim();
    if (!q) return;
    onClose();
    router.push(`/search?q=${encodeURIComponent(q)}`);
  };

  const has = res.products.length || res.collections.length;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} onClick={onClose} className="fixed inset-0 z-[70] bg-[#0E0612]/60 backdrop-blur-[2px]" />
          <motion.div role="dialog" aria-modal="true" aria-label="Search" initial={{ y: '-100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.7, ease }}
            className="fixed top-0 inset-x-0 z-[75] bg-[#F9F7FA] text-[#15091C] shadow-[0_40px_100px_rgba(0,0,0,0.35)] max-h-[92dvh] overflow-y-auto" data-lenis-prevent>
            <div className="max-w-[1100px] mx-auto px-6 md:px-12 pt-8 pb-12 md:pt-12 md:pb-16">
              <div className="flex justify-end mb-2">
                <button type="button" onClick={onClose} className="text-[10px] uppercase tracking-[0.34em] text-[#15091C]/60 hover:text-[#15091C] transition-colors py-2">Close</button>
              </div>
              <form onSubmit={submit} className="flex items-center gap-5 border-b border-[#15091C]/20 focus-within:border-[#C8A97E] transition-colors duration-500 pb-4">
                <span className="text-[#15091C]/50"><SearchIcon /></span>
                <label htmlFor="header-search" className="sr-only">Search the collection</label>
                <input id="header-search" autoFocus value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search the collection" autoComplete="off"
                  className="w-full bg-transparent outline-none border-none focus:ring-0 font-serif text-3xl md:text-5xl placeholder:text-[#15091C]/30" />
              </form>

              <div className="mt-10 md:mt-12 min-h-[140px]">
                {term.trim().length < 2 && quickLinks.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/55 mb-5">Explore</p>
                    <div className="flex flex-wrap gap-3">
                      {quickLinks.map((l) => (
                        <Link key={l.id} href={toAppPath(l.url)} onClick={onClose} className="border border-[#15091C]/15 hover:border-[#C8A97E] px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] transition-colors duration-500">{l.title}</Link>
                      ))}
                    </div>
                  </div>
                )}

                {term.trim().length >= 2 && !loading && !has && (
                  <p className="text-[15px] font-light text-[#15091C]/60">No matches for &ldquo;{term.trim()}&rdquo;. Try a scent family or a note, like oud or rose.</p>
                )}

                {res.collections.length > 0 && (
                  <div className="mb-10">
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/55 mb-4">Collections</p>
                    <div className="flex flex-wrap gap-3">
                      {res.collections.map((c) => (
                        <Link key={c.id} href={`/collections/${c.handle}`} onClick={onClose} className="border border-[#15091C]/15 hover:border-[#C8A97E] px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] transition-colors duration-500">{c.title}</Link>
                      ))}
                    </div>
                  </div>
                )}

                {res.products.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/55 mb-4">Essences</p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-x-5 gap-y-8">
                      {res.products.map((p) => (
                        <Link key={p.id} href={`/products/${p.handle}`} onClick={onClose} className="group flex items-center gap-4">
                          <span className="relative w-16 h-20 shrink-0 bg-[#F3EFF5] overflow-hidden">
                            {p.featuredImage?.url && <Image src={p.featuredImage.url} alt={p.featuredImage.altText || p.title} fill sizes="64px" className="object-cover mix-blend-multiply transition-transform duration-700 group-hover:scale-110" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block font-serif text-xl leading-tight group-hover:text-[#8a6d43] transition-colors duration-500 line-clamp-2">{p.title}</span>
                            <span className="block text-[12px] tracking-[0.14em] text-[#15091C]/60 mt-1">&#8377;{Math.round(parseFloat(p.priceRange.minVariantPrice.amount))}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                    <button type="button" onClick={submit} className="mt-10 inline-flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] group">
                      View all results <span className="w-8 h-px bg-[#C8A97E] group-hover:w-14 transition-all duration-700" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------- mega menu (columns + promo image), built from the nested Shopify menu ---------- */
export function featureFor(item, features = []) {
  const key = (item.title || '').trim().toLowerCase();
  const admin = features.find((f) => f.menuItem === key);
  if (admin) return { image: admin.image, alt: admin.alt || item.title, heading: admin.heading, caption: admin.caption, link: admin.link || item.url };
  const img = item.resource?.image || item.resource?.featuredImage;
  if (img?.url) return { image: img.url, alt: img.altText || item.title, heading: item.title, caption: '', link: item.url };
  return null;
}

export function MegaPanel({ item, feature, light }) {
  const kids = item.items || [];
  const groups = kids.filter((k) => k.items?.length);
  const leaves = kids.filter((k) => !k.items?.length);
  const cols = [...groups.map((g) => ({ key: g.id, title: g.title, url: g.url, links: g.items })), ...(leaves.length ? [{ key: 'more', title: 'Explore', url: null, links: leaves }] : [])].slice(0, 6);

  const wrap = light
    ? 'bg-white border-t border-[#15091C]/10 shadow-[0_40px_80px_rgba(21,9,28,0.14)] text-[#15091C]'
    : 'bg-[#15091C] border-t border-[#C8A97E]/20 shadow-[0_40px_80px_rgba(0,0,0,0.5)] text-white';
  const head = light ? 'text-[#8a6d43]' : 'text-[#C8A97E]';
  const rule = light ? 'border-[#15091C]/10' : 'border-white/10';
  const link = light ? 'text-[#15091C]/75 hover:text-[#15091C]' : 'text-white/70 hover:text-white';

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.35, ease }}
      className={`absolute left-0 right-0 top-full z-50 ${wrap}`}>
      <div className="max-w-[1500px] mx-auto px-10 py-12 grid gap-x-14 gap-y-8"
        style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))${feature ? ' minmax(280px, 340px)' : ''}` }}>
        {cols.map((c) => (
          <div key={c.key} className="min-w-0">
            <p className={`mb-6 text-[11px] uppercase tracking-[0.26em] font-medium ${head}`}>
              {c.url ? <Link href={toAppPath(c.url)} className="hover:opacity-70 transition-opacity">{c.title}</Link> : c.title}
            </p>
            <ul className="space-y-4">
              {c.links.map((l) => (
                <li key={l.id}>
                  <Link href={toAppPath(l.url)} className={`group inline-flex items-center gap-2 text-[15px] font-light normal-case tracking-normal transition-colors duration-300 ${link}`}>
                    <span className="w-0 group-hover:w-3 h-px bg-[#C8A97E] transition-all duration-500" />
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        {feature && (
          <Link href={toAppPath(feature.link)} className="group relative block self-start aspect-[16/11] overflow-hidden bg-[#15091C]">
            <Image src={feature.image} alt={feature.alt} fill sizes="340px" className="object-cover transition-transform duration-[1.6s] ease-luxe group-hover:scale-105" />
            <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/80 via-transparent to-transparent" />
            {(feature.heading || feature.caption) && (
              <span className="absolute left-5 right-5 bottom-4 text-white normal-case tracking-normal">
                {feature.heading && <span className="block font-serif text-2xl leading-tight">{feature.heading}</span>}
                {feature.caption && <span className="block text-[12px] font-light text-white/75 mt-1">{feature.caption}</span>}
              </span>
            )}
          </Link>
        )}
      </div>
      <div className={`border-t ${rule}`}>
        <div className="max-w-[1400px] mx-auto px-10 py-4">
          <Link href={toAppPath(item.url)} className={`group inline-flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] ${head}`}>
            View all {item.title}
            <span className="w-8 h-px bg-[#C8A97E] group-hover:w-14 transition-all duration-700" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- header ---------- */
export default function NavbarClient({ menuItems }) {
  const { openCart, cartItems } = useCart();
  const menu = useLiveMenu(menuItems);
  const wrapRef = useRef(null);      // the space left of the logo
  const measureRef = useRef(null);   // invisible copy of the menu, used to measure item widths
  const [fit, setFit] = useState(menu.length); // how many items fit inline; the rest go to "More"
  const [features, setFeatures] = useState([]);
  const closeTimer = useRef(null);
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [dd, setDd] = useState(null);          // open desktop dropdown (level 1)
  const [sub, setSub] = useState(null);        // open flyout (level 2)
  const [mExp, setMExp] = useState(null);
  const [mSub, setMSub] = useState(null);

  const cartCount = cartItems.reduce((t, i) => t + i.quantity, 0);

  useIsoLayoutEffect(() => {
    const wrap = wrapRef.current;
    const m = measureRef.current;
    if (!wrap || !m) return;
    const calc = () => {
      if (getComputedStyle(m).display === 'none') return; // below xl the hamburger is used
      const widths = [...m.children].map((k) => k.getBoundingClientRect().width);
      const gap = parseFloat(getComputedStyle(m).columnGap) || 28;
      setFit(fitCount(widths, wrap.clientWidth, gap, 84));
    };
    calc();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(calc) : null;
    ro?.observe(wrap);
    document.fonts?.ready?.then(calc);
    return () => ro?.disconnect();
  }, [menu]);

  useEffect(() => { getMegaMenuFeatures().then(setFeatures).catch(() => {}); }, []);
  const openDd = (id) => { clearTimeout(closeTimer.current); setDd(id); };
  const closeDd = () => { clearTimeout(closeTimer.current); closeTimer.current = setTimeout(() => { setDd(null); setSub(null); }, 160); };

  useEffect(() => {
    if (window.__lenis) window.__lenis.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    setMobileOpen(false); setSearchOpen(false); setDd(null); setSub(null);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) { document.body.style.overflow = 'hidden'; window.__lenis?.stop(); }
    else { document.body.style.overflow = 'unset'; window.__lenis?.start(); }
    return () => { document.body.style.overflow = 'unset'; window.__lenis?.start(); };
  }, [mobileOpen]);

  const isHome = pathname === '/';
  const overHero = isHome && !scrolled;
  const light = overHero ? false : isHome ? true : INNER_TONE === 'light';

  const menuOpen = dd !== null;
  const barClass = overHero && !menuOpen
    ? 'bg-gradient-to-b from-[#15091C]/80 via-[#15091C]/25 to-transparent'
    : light
      ? 'bg-white border-b border-[#15091C]/10'
      : 'bg-[#15091C]/95 backdrop-blur-2xl border-b border-[#C8A97E]/15';
  const text = light ? 'text-[#15091C]' : 'text-white/90';
  const logoFilter = light ? 'brightness-0' : '';
  const panel = light
    ? 'bg-white border border-[#15091C]/10 shadow-[0_30px_70px_rgba(21,9,28,0.14)]'
    : 'bg-[#15091C]/95 border border-[#C8A97E]/20 shadow-[0_30px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl';
  const panelLink = light ? 'text-[#15091C]/75 hover:text-[#15091C] hover:bg-[#C8A97E]/10' : 'text-white/75 hover:text-[#C8A97E] hover:bg-white/5';

  const isActive = (url) => {
    const p = toAppPath(url);
    return !isExternal(p) && (p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`));
  };

  const quickLinks = useMemo(() => {
    const out = [];
    const walk = (items) => items.forEach((it) => {
      if (it.items?.length) walk(it.items);
      else if (it.url && out.length < 8) out.push(it);
    });
    walk(menu);
    return out;
  }, [menu]);

  const iconBtn = `relative p-2 transition-colors duration-500 hover:text-[#C8A97E] ${text}`;

  const Bag = (
    <button type="button" onClick={openCart} aria-label={`Open cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`} className={iconBtn}>
      <BagIcon />
      <AnimatePresence initial={false}>
        {cartCount > 0 && (
          <motion.span key={cartCount} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.35, ease }}
            className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C8A97E] text-[#15091C] text-[10px] font-medium flex items-center justify-center leading-none">
            {cartCount}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );

  const linkCls = 'flex items-center gap-1.5 text-[10px] xl:text-[11px] tracking-[0.2em] uppercase font-light whitespace-nowrap';

  return (
    <>
      <header className={`fixed w-full top-0 z-40 transition-colors duration-700 ${barClass}`}>
        <Announcement visible={!scrolled} />

        <nav aria-label="Main" className="w-full">
          <div className={`max-w-[1800px] mx-auto px-5 md:px-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:grid-cols-[auto_minmax(0,1fr)_auto] items-center xl:items-stretch gap-4 xl:gap-0 transition-[height] duration-500 ${scrolled ? 'h-[60px] md:h-[72px]' : 'h-[64px] md:h-[84px]'}`}>

            {/* LEFT: desktop menu from Shopify / mobile hamburger */}
            <div ref={wrapRef} className="relative flex items-center xl:items-stretch min-w-0 xl:order-2 xl:pl-10">
              <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open menu" className={`xl:hidden -ml-2 p-2 group ${text}`}>
                <span className="flex flex-col gap-[6px] w-6">
                  <span className="block h-px w-6 bg-current transition-all duration-300 group-hover:bg-[#C8A97E]" />
                  <span className="block h-px w-4 bg-current transition-all duration-300 group-hover:w-6 group-hover:bg-[#C8A97E]" />
                </span>
              </button>

              <ul ref={measureRef} aria-hidden="true" className="hidden xl:flex absolute left-0 top-0 invisible pointer-events-none items-center gap-x-7 whitespace-nowrap">
                {menu.map((item) => (
                  <li key={item.id}>
                    <span className={`${linkCls} py-3`}>
                      {item.title}
                      {(item.items || []).length > 0 && <svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true"><path d="M.5.5 4 4 7.5.5" /></svg>}
                    </span>
                  </li>
                ))}
              </ul>

              <ul className={`hidden xl:flex items-stretch gap-x-7 h-full ${text}`}>
                {menu.slice(0, fit).map((item) => {
                  const kids = item.items || [];
                  const has = kids.length > 0;
                  const mega = kids.some((k) => k.items?.length);
                  const active = isActive(item.url);
                  return (
                    <li key={item.id} className={`${mega ? '' : 'relative'} flex items-stretch`}
                      onMouseEnter={() => (has ? openDd(item.id) : setDd(null))}
                      onMouseLeave={() => has && closeDd()}
                      onFocus={() => has && openDd(item.id)}
                      onBlur={(e) => { if (has && !e.currentTarget.contains(e.relatedTarget)) closeDd(); }}>
                      <Link href={toAppPath(item.url)} aria-haspopup={has || undefined} aria-expanded={has ? dd === item.id : undefined} className={`${linkCls} group relative h-full hover:text-[#C8A97E] transition-colors duration-500`}>
                        {item.title}
                        {has && <svg width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" strokeWidth="0.9" className={`opacity-60 transition-transform duration-500 ${dd === item.id ? 'rotate-180' : ''}`}><path d="M.5.5 4 4 7.5.5" /></svg>}
                        <span className={`absolute bottom-0 left-0 h-[2px] bg-[#C8A97E] transition-all duration-700 ease-luxe ${active || dd === item.id ? 'w-full' : 'w-0 group-hover:w-full'}`} />
                      </Link>

                      <AnimatePresence>
                        {has && dd === item.id && mega && <MegaPanel item={item} feature={featureFor(item, features)} light={light} />}

                        {has && dd === item.id && !mega && (
                          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.3, ease }} className="absolute top-full left-0 pt-2 w-64 z-50">
                            <div className={`${panel} py-3 px-3 flex flex-col`}>
                              {kids.map((k) => (
                                <Link key={k.id} href={toAppPath(k.url)} className={`text-[10px] uppercase tracking-[0.2em] py-2.5 px-3 transition-colors duration-300 ${panelLink}`}>{k.title}</Link>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}

                {fit < menu.length && (
                  <li className="relative flex items-stretch" onMouseEnter={() => openDd('__more')} onMouseLeave={closeDd} onFocus={() => openDd('__more')}
                    onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) closeDd(); }}>
                    <button type="button" aria-haspopup="true" aria-expanded={dd === '__more'} className={`${linkCls} group h-full hover:text-[#C8A97E] transition-colors duration-500`}>
                      More
                      <svg width="8" height="5" viewBox="0 0 8 5" fill="none" stroke="currentColor" strokeWidth="0.9" className={`opacity-60 transition-transform duration-500 ${dd === '__more' ? 'rotate-180' : ''}`}><path d="M.5.5 4 4 7.5.5" /></svg>
                    </button>
                    <AnimatePresence>
                      {dd === '__more' && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.3, ease }} className="absolute top-full left-0 pt-2 w-60 z-50">
                          <div className={`${panel} py-3 px-3 flex flex-col`}>
                            {menu.slice(fit).map((k) => (
                              <Link key={k.id} href={toAppPath(k.url)} className={`text-[11px] uppercase tracking-[0.2em] py-2.5 px-3 transition-colors duration-300 ${panelLink}`}>{k.title}</Link>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </li>
                )}
              </ul>
            </div>

            {/* LOGO: centre on phones, left on desktop (like ISAK) */}
            <Link href="/" aria-label="SIMPBLISS home" className="relative block self-center w-32 h-10 md:w-44 md:h-14 group xl:order-1" onClick={() => setMobileOpen(false)}>
              <Image src="/simpblisslogoji.png" alt="SIMPBLISS" fill priority sizes="(max-width: 768px) 128px, 176px"
                className={`object-contain transition-all duration-700 opacity-95 group-hover:opacity-100 ${logoFilter}`} />
            </Link>

            {/* RIGHT: account, search, cart (same order as ISAK) */}
            <div className="flex items-center justify-end gap-1 md:gap-3 xl:order-3 self-center">
              <Link href="/account" aria-label="Account" className={`hidden md:block ${iconBtn}`}><UserIcon /></Link>
              <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className={iconBtn}><SearchIcon /></button>
              {Bag}
            </div>
          </div>
        </nav>
      </header>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} quickLinks={quickLinks} />

      {/* FULL-SCREEN MOBILE MENU */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, y: '-100%' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '-100%' }} transition={{ duration: 0.8, ease }}
            className="fixed inset-0 w-full h-[100dvh] bg-[#15091C] z-[100] flex flex-col px-6 pt-8 pb-12 overflow-y-auto" data-lenis-prevent>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[500px] bg-[#C8A97E]/5 blur-[120px] rounded-full pointer-events-none" />

            <div className="flex justify-between items-center relative z-10 w-full mb-8 shrink-0">
              <span className="text-[10px] uppercase tracking-[0.4em] text-[#C8A97E]/70">Menu</span>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu" className="p-2 -mr-2 group">
                <span className="relative w-8 h-8 flex items-center justify-center">
                  <span className="absolute w-6 h-px bg-white/80 rotate-45 group-hover:bg-[#C8A97E] transition-colors duration-500" />
                  <span className="absolute w-6 h-px bg-white/80 -rotate-45 group-hover:bg-[#C8A97E] transition-colors duration-500" />
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-4 relative z-10 mt-2 px-2 shrink-0">
              {menu.map((item) => {
                const kids = item.items || [];
                const has = kids.length > 0;
                const exp = mExp === item.id;
                const big = 'text-[2.25rem] sm:text-[3.25rem] font-serif font-light text-white/90 group-hover:text-[#C8A97E] transition-colors duration-500 tracking-tight leading-none';
                return (
                  <div key={item.id} className="border-b border-white/5 pb-3">
                    <div className="flex justify-between items-center w-full">
                      {has ? (
                        <button type="button" onClick={() => setMExp(exp ? null : item.id)} aria-expanded={exp} className="flex items-baseline group w-full py-1 text-left flex-1"><span className={big}>{item.title}</span></button>
                      ) : (
                        <Link href={toAppPath(item.url)} onClick={() => setMobileOpen(false)} className="flex items-baseline group w-full py-1 text-left flex-1"><span className={big}>{item.title}</span></Link>
                      )}
                      {has && <button type="button" onClick={() => setMExp(exp ? null : item.id)} aria-label={exp ? 'Collapse' : 'Expand'} className="text-[#C8A97E] text-lg px-4 py-2 shrink-0">{exp ? '\u2212' : '+'}</button>}
                    </div>

                    <AnimatePresence initial={false}>
                      {has && exp && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                          <div className="flex flex-col gap-3 pl-6 pt-3 pb-2 border-l border-[#C8A97E]/20 ml-3">
                            {kids.map((k) => {
                              const kk = k.items || [];
                              const kExp = mSub === k.id;
                              return (
                                <div key={k.id} className="flex flex-col">
                                  <div className="flex justify-between items-center py-1 w-full">
                                    {kk.length ? (
                                      <button type="button" onClick={() => setMSub(kExp ? null : k.id)} className="text-[11px] uppercase tracking-[0.22em] text-white/75 hover:text-[#C8A97E] transition-colors text-left flex-1">{k.title}</button>
                                    ) : (
                                      <Link href={toAppPath(k.url)} onClick={() => setMobileOpen(false)} className="text-[11px] uppercase tracking-[0.22em] text-white/75 hover:text-[#C8A97E] transition-colors text-left flex-1">{k.title}</Link>
                                    )}
                                    {kk.length > 0 && <button type="button" onClick={() => setMSub(kExp ? null : k.id)} className="text-[#C8A97E] px-3 py-1 shrink-0">{kExp ? '\u2212' : '+'}</button>}
                                  </div>
                                  {kk.length > 0 && kExp && (
                                    <div className="flex flex-col gap-2 pl-5 pt-2 border-l border-white/10 ml-1">
                                      {kk.map((g) => (
                                        <Link key={g.id} href={toAppPath(g.url)} onClick={() => setMobileOpen(false)} className="text-[10px] uppercase tracking-[0.2em] text-white/55 hover:text-[#C8A97E] transition-colors py-1">{g.title}</Link>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            <div className="mt-12 mb-6 relative z-10 w-full px-2 shrink-0">
              <div className="w-full h-px bg-white/10 mb-8" />
              <div className="grid grid-cols-2 gap-y-8 gap-x-4 text-[10px] tracking-[0.28em] uppercase text-white/65">
                <Link href="/account" onClick={() => setMobileOpen(false)} className="hover:text-[#C8A97E] transition-colors w-fit">Account</Link>
                <button type="button" onClick={() => { setMobileOpen(false); setTimeout(() => setSearchOpen(true), 400); }} className="hover:text-[#C8A97E] transition-colors text-left w-fit">Search</button>
                <button type="button" onClick={() => { setMobileOpen(false); setTimeout(openCart, 500); }} className="hover:text-[#C8A97E] transition-colors text-left flex gap-1.5 w-fit">Cart <span className="text-[#C8A97E]">({cartCount})</span></button>
                <Link href="/contact" onClick={() => setMobileOpen(false)} className="hover:text-[#C8A97E] transition-colors w-fit">Contact</Link>
              </div>
              <div className="mt-12 flex justify-between items-center text-[9px] text-white/35 uppercase tracking-[0.3em]">
                <span>&copy; SIMPBLISS</span>
                <span>Essence of Nature</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
