"use client";
import { useEffect, useRef, useState } from 'react';

// "Share" button for a product: a small menu with WhatsApp, Facebook, X, Email, Copy link,
// plus the phone's own share sheet when the device has one.
export default function ShareMenu({ title }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  const box = useRef(null);

  useEffect(() => { setNative(typeof navigator !== 'undefined' && !!navigator.share); }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('touchstart', away);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('touchstart', away); document.removeEventListener('keydown', key); };
  }, [open]);

  const toggle = () => {
    if (!open) setUrl(`${window.location.origin}${window.location.pathname}`); // clean link, no tracking params
    setOpen((o) => !o);
  };

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { label: 'Email', href: `mailto:?subject=${t}&body=${u}` },
  ];
  const item = 'block w-full text-left px-4 py-3 text-[12px] uppercase tracking-[0.2em] text-[#15091C] hover:bg-[#C8A97E]/15 transition-colors';

  return (
    <div ref={box} className="relative shrink-0">
      <button type="button" onClick={toggle} aria-expanded={open} aria-haspopup="true" aria-label="Share this product"
        className="inline-flex items-center gap-2.5 border border-[#15091C]/25 hover:border-[#8a6d43] hover:text-[#8a6d43] px-4 py-2.5 text-[11px] uppercase tracking-[0.24em] text-[#15091C] transition-colors duration-500">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="2.6" /><circle cx="6" cy="12" r="2.6" /><circle cx="18" cy="19" r="2.6" /><path d="M8.3 10.7l7.4-4.4M8.3 13.3l7.4 4.4" />
        </svg>
        Share
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#15091C]/12 shadow-[0_20px_50px_rgba(21,9,28,0.18)] z-30 py-1.5">
          {native && (
            <button type="button" role="menuitem" className={item} onClick={() => { navigator.share({ title, url }).catch(() => {}); setOpen(false); }}>More apps</button>
          )}
          {links.map((l) => (
            <a key={l.label} role="menuitem" href={l.href} target="_blank" rel="noopener noreferrer" className={item} onClick={() => setOpen(false)}>{l.label}</a>
          ))}
          <button type="button" role="menuitem" className={item} aria-live="polite"
            onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => { setCopied(false); setOpen(false); }, 1200); } catch (e) {} }}>
            {copied ? 'Link copied' : 'Copy link'}
          </button>
        </div>
      )}
    </div>
  );
}
