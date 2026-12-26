"use client";
import { useEffect, useState } from 'react';

// Share links for a blog post: WhatsApp, Facebook, X, LinkedIn, email, copy link,
// and the phone's own share sheet when the device has one.
export default function ShareBar({ url, title }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => { setNative(typeof navigator !== 'undefined' && !!navigator.share); }, []);

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${t}%20${u}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: 'X', href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: 'Email', href: `mailto:?subject=${t}&body=${u}` },
  ];

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2200); } catch (e) {}
  };
  const pill = 'inline-flex items-center border border-[#15091C]/25 hover:border-[#8a6d43] hover:text-[#8a6d43] px-4 py-2.5 text-[11px] uppercase tracking-[0.22em] text-[#15091C] transition-colors duration-500';

  return (
    <div className="mt-16 pt-8 border-t border-[#15091C]/10">
      <p className="text-[11px] uppercase tracking-[0.3em] text-[#15091C]/70 mb-4">Share this story</p>
      <div className="flex flex-wrap gap-2.5">
        {native && (
          <button type="button" onClick={() => navigator.share({ title, url }).catch(() => {})} className={`${pill} bg-[#15091C] text-white border-[#15091C] hover:bg-[#8a6d43] hover:text-white`}>Share</button>
        )}
        {links.map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={pill} aria-label={`Share on ${l.label}`}>{l.label}</a>
        ))}
        <button type="button" onClick={copy} className={pill} aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</button>
      </div>
    </div>
  );
}
