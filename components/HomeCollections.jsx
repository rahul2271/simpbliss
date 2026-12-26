"use client";
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { reveal, stagger, vp } from '../lib/motion';
import ScrollProgress from './ScrollProgress';


function Head({ title, intro, dark = false }) {
  return (
    <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
      className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-6 mb-7 md:mb-14 px-6 md:px-16">
      <h2 className={`font-serif text-4xl sm:text-5xl md:text-7xl lg:text-[5.5rem] leading-[0.95] tracking-tight ${dark ? 'text-white' : 'text-[#15091C]'}`}>{title}</h2>
      {intro && <p className={`text-[14px] md:text-[15px] font-light leading-[1.8] md:leading-[1.9] max-w-sm ${dark ? 'text-white/60' : 'text-[#15091C]/60'}`}>{intro}</p>}
    </motion.div>
  );
}

// A tile is a link when its Shopify collection exists; otherwise it is shown as "Coming soon"
function Tile({ item, className = '', children }) {
  if (item.href) return <Link href={item.href} className={`group block ${className}`}>{children}</Link>;
  return <div aria-disabled="true" className={`block cursor-default ${className}`}>{children}</div>;
}

const Soon = () => <span className="absolute top-4 right-4 text-[9px] uppercase tracking-[0.26em] text-white/70 border border-white/25 px-3 py-1.5 backdrop-blur-sm z-10">Coming soon</span>;

/* ------------------------------ OCCASIONS ------------------------------ */
export function OccasionsSection({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-24 bg-[#F9F7FA] max-w-[1800px] mx-auto overflow-hidden flex flex-col" aria-labelledby="occasions-title">
      <span id="occasions-title" className="sr-only">Shop by occasion</span>
      <Head title="Shop by occasion" intro="Choose the oil for the moment you are dressing for." />
      <ScrollProgress forId="car-occasions" />
      <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
        id="car-occasions" className="flex md:grid md:grid-cols-4 gap-4 md:gap-8 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-pl-6 hide-scrollbar px-6 md:px-16 pb-2 md:pb-20">
        {items.map((m, i) => (
          <motion.div key={m.key} variants={reveal} className={`h-[54svh] sm:h-[58svh] md:h-[64vh] w-[70vw] sm:w-[44vw] md:w-auto shrink-0 snap-start ${i % 2 ? 'md:mt-16' : ''}`}>
            <Tile item={m} className="relative w-full h-full overflow-hidden bg-[#15091C]">
              {m.image && (
                <Image src={m.image} alt={m.imageAlt} fill sizes="(max-width: 768px) 70vw, 25vw"
                  className={`object-cover transition-all duration-[2.5s] ease-luxe ${m.href ? (m.customImage ? 'group-hover:scale-[1.05]' : 'opacity-90 group-hover:opacity-100 group-hover:scale-[1.05]') : 'opacity-50'}`} />
              )}
              <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/90 via-[#15091C]/10 to-transparent" />
              {!m.href && <Soon />}
              <span className="absolute bottom-6 md:bottom-9 inset-x-6 md:inset-x-8 block">
                <span className="block text-white font-serif text-2xl md:text-4xl leading-tight mb-2 md:mb-3">{m.label}</span>
                <span className="block text-[12px] md:text-[13px] font-light text-white/70 leading-[1.6] md:leading-[1.7] mb-4 md:mb-5">{m.desc}</span>
                <span className="block w-8 h-px bg-[#C8A97E] group-hover:w-20 transition-all duration-700 ease-luxe" />
              </span>
            </Tile>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

/* -------------------------------- NOTES -------------------------------- */
export function NotesSection({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-24 bg-white border-y border-[#15091C]/5" aria-labelledby="notes-title">
      <span id="notes-title" className="sr-only">Shop by notes</span>
      <div className="max-w-[1500px] mx-auto">
        <Head title="Shop by notes" intro="Start from the scent family you are drawn to and explore every oil built on it." />
        <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
          className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-5 px-5 md:px-16">
          {items.map((n) => (
            <motion.div key={n.key} variants={reveal}>
              <Tile item={n} className="relative aspect-[4/5] md:aspect-[4/3] overflow-hidden">
                <span className="absolute inset-0 block" style={{ background: n.tint || '#15091C' }} />
                {n.image && (
                  <Image src={n.image} alt={n.imageAlt} fill sizes="(max-width: 1024px) 50vw, 33vw"
                    className={`object-cover transition-all duration-[2.2s] ease-luxe ${n.customImage ? (n.href ? 'group-hover:scale-[1.06]' : 'opacity-60') : `mix-blend-luminosity ${n.href ? 'opacity-45 group-hover:opacity-70 group-hover:scale-[1.06]' : 'opacity-25'}`}`} />
                )}
                <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span className="absolute inset-3 md:inset-4 border border-[#C8A97E]/0 group-hover:border-[#C8A97E]/45 transition-colors duration-1000 pointer-events-none" />
                {!n.href && <Soon />}
                <span className="absolute inset-x-4 md:inset-x-8 bottom-4 md:bottom-8 block text-white">
                  <span className="block font-serif text-[1.65rem] sm:text-3xl md:text-5xl leading-[1] mb-2 md:mb-3">{n.label}</span>
                  <span className="hidden sm:block text-[12px] md:text-[13px] font-light text-white/70 leading-[1.6] mb-3 md:mb-4 max-w-[16rem]">{n.desc}</span>
                  <span className="block w-8 h-px bg-[#C8A97E] group-hover:w-20 transition-all duration-700 ease-luxe" />
                </span>
              </Tile>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------- STRENGTH ------------------------------- */
function Meter({ level, dark = false }) {
  return (
    <span className="flex items-end gap-2 h-12 md:h-16" aria-hidden="true">
      {[1, 2, 3].map((b) => (
        <span key={b} className={`w-3 transition-colors duration-700 ${b <= level ? 'bg-[#C8A97E]' : dark ? 'bg-white/25' : 'bg-[#15091C]/12'}`} style={{ height: `${28 + b * 24}%` }} />
      ))}
    </span>
  );
}

export function StrengthSection({ items = [] }) {
  if (!items.length) return null;
  return (
    <section className="py-12 md:py-24 bg-[#F9F7FA]" aria-labelledby="strength-title">
      <span id="strength-title" className="sr-only">Shop by strength</span>
      <div className="max-w-[1500px] mx-auto">
        <Head title="Shop by strength" intro="From a whisper to a statement. Pick how present you want your scent to be." />
        <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
          className="grid md:grid-cols-3 gap-3 md:gap-8 px-5 md:px-16">
          {items.map((s) => (
            <motion.div key={s.key} variants={reveal}>
              {s.image ? (
                <Tile item={s} className="relative min-h-[340px] md:min-h-[500px] h-full overflow-hidden bg-[#15091C] p-6 md:p-10 flex flex-col justify-between">
                  <Image src={s.image} alt={s.imageAlt} fill sizes="(max-width: 768px) 100vw, 33vw"
                    className={`object-cover transition-transform duration-[2.2s] ease-luxe ${s.href ? 'group-hover:scale-[1.05]' : 'opacity-60'}`} />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#15091C]/90 via-[#15091C]/20 to-[#15091C]/30" />
                  {!s.href && <Soon />}
                  <span className="relative flex items-start justify-between gap-6">
                    <Meter level={s.level} dark />
                    <span className="text-[10px] uppercase tracking-[0.3em] text-white/70 pt-1">{s.level} / 3</span>
                  </span>
                  <span className="relative block text-white">
                    <span className="block font-serif text-3xl md:text-5xl leading-[1] mb-3 md:mb-4">{s.label}</span>
                    <span className="block text-[13px] md:text-[14px] font-light text-white/75 leading-[1.7] md:leading-[1.9] mb-5 md:mb-6 max-w-xs">{s.desc}</span>
                    <span className="block w-8 h-px bg-[#C8A97E] group-hover:w-20 transition-all duration-700 ease-luxe" />
                  </span>
                </Tile>
              ) : (
                <Tile item={s} className="relative bg-white border border-[#15091C]/10 hover:border-[#C8A97E]/70 transition-colors duration-700 p-6 md:p-10 h-full">
                  <span className="flex items-start justify-between gap-6 mb-7 md:mb-14">
                    <Meter level={s.level} />
                    <span className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/50 pt-1">{s.level} / 3</span>
                  </span>
                  <span className="block font-serif text-3xl md:text-5xl leading-[1] text-[#15091C] mb-3 md:mb-5 group-hover:text-[#8a6d43] transition-colors duration-500">{s.label}</span>
                  <span className="block text-[13px] md:text-[14px] font-light text-[#15091C]/65 leading-[1.7] md:leading-[1.9] mb-5 md:mb-8 max-w-xs">{s.desc}</span>
                  {s.href ? (
                    <span className="inline-flex items-center gap-4 text-[10px] uppercase tracking-[0.3em] text-[#15091C]">
                      Explore <span className="w-8 h-px bg-[#C8A97E] group-hover:w-16 transition-all duration-700 ease-luxe" />
                    </span>
                  ) : (
                    <span className="text-[10px] uppercase tracking-[0.3em] text-[#15091C]/40">Coming soon</span>
                  )}
                </Tile>
              )}
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
