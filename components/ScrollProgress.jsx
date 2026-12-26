"use client";
import { useEffect, useState } from 'react';

// Thin gold progress line under a horizontally scrolling row (mobile only).
// Put it anywhere inside a `flex flex-col` parent; `order-last` keeps it below the row.
export default function ScrollProgress({ forId, dark = false, inset = true }) {
  const [s, setS] = useState({ show: false, ratio: 1, pos: 0 });

  useEffect(() => {
    const el = document.getElementById(forId);
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setS({ show: max > 8, ratio: el.clientWidth / el.scrollWidth, pos: max > 0 ? el.scrollLeft / max : 0 });
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => { el.removeEventListener('scroll', update); window.removeEventListener('resize', update); ro?.disconnect(); };
  }, [forId]);

  if (!s.show) return null;
  const width = Math.max(14, s.ratio * 100);
  return (
    <div className={`order-last md:hidden ${inset ? 'mx-6' : ''} mt-4 h-[2px] relative overflow-hidden`} aria-hidden="true" style={{ background: dark ? 'rgba(255,255,255,0.15)' : 'rgba(21,9,28,0.1)' }}>
      <span className="absolute top-0 h-full bg-[#C8A97E]" style={{ width: `${width}%`, left: `${s.pos * (100 - width)}%` }} />
    </div>
  );
}
