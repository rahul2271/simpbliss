"use client";
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ease, reveal, stagger, vp } from '../lib/motion';
import ScrollProgress from './ScrollProgress';
import { OccasionsSection, NotesSection, StrengthSection } from './HomeCollections';


const PROMISES = [
  'Alcohol-free and skin-friendly',
  'Long-lasting aroma',
  'Unisex fragrance',
  'IFRA-compliant and non-irritating',
];

const BOTANICALS = [
  { title: 'Assam Oud', desc: 'Wild-harvested resinous heartwood with a smoky, grounding warmth.', img: '/Assamoud.webp' },
  { title: 'Kannauj Rose', desc: 'Copper-pot hydro-distilled Damask petals, captured at dawn.', img: '/Kannaujroses.webp' },
  { title: 'Mysore Vetiver', desc: 'Root-deep, earthy layers that fix the scent on skin, naturally.', img: '/mysore.webp' },
];

// Edit this block to change the quote. Only keep a publication name here
// if the quote was really published there.
const PRESS = {
  quote: 'A revelation in modern perfumery. It lingers not as a shout, but as a deeply intimate secret shared only with those closest to you.',
  source: 'Vogue India',
};

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

function SectionHead({ title, link }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-6 mb-7 md:mb-14 px-6 md:px-16">
      <h2 className="font-serif text-4xl sm:text-5xl md:text-7xl lg:text-[5.5rem] leading-[0.95] tracking-tight text-[#15091C]">{title}</h2>
      {link && (
        <Link href={link.href} className="group inline-flex items-center gap-5 text-[10px] uppercase tracking-[0.32em] text-[#15091C]">
          <span>{link.label}</span>
          <span className="w-10 h-px bg-[#15091C] group-hover:w-20 group-hover:bg-[#C8A97E] transition-all duration-700 ease-luxe" />
        </Link>
      )}
    </div>
  );
}

export default function SmoothHome({ products = [], collections = [], groups = {} }) {
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 1000], [0, 200]);
  const heroOpacity = useTransform(scrollY, [0, 700], [1, 0.2]);
  const [desktop, setDesktop] = useState(false);   // parallax only where it is smooth
  const [ctaDelay, setCtaDelay] = useState(null);  // wait for the intro curtain only if it plays

  useEffect(() => {
    setDesktop(window.matchMedia('(min-width: 768px) and (pointer: fine)').matches);
    let seen = false;
    try { seen = sessionStorage.getItem('sb_intro') === '1'; } catch (e) {}
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCtaDelay(seen || calm ? 0.25 : 2.1);
  }, []);

  return (
    <div className="bg-[#F9F7FA] text-[#15091C] overflow-x-clip font-sans">

      {/* HERO — the banner is the statement; everything else stays quiet */}
      <section className="relative w-full h-[84svh] md:h-screen bg-[#0E0612] overflow-hidden">
        <motion.div style={desktop ? { y: heroY, opacity: heroOpacity } : undefined} className="absolute inset-0">
          <Link href="/collections/all" aria-label="Shop the collection" className="group block absolute inset-0">
            <div className="hidden md:block absolute inset-0">
              <Image src="/bannerblackopium1.webp" alt="SIMPBLISS Black Opium perfume oil" fill priority quality={90} sizes="100vw"
                className="object-cover transition-transform duration-[8s] ease-luxe group-hover:scale-[1.03]" />
            </div>
            <div className="md:hidden absolute inset-0">
              <Image src="/bannerblackopium1mm.webp" alt="SIMPBLISS Black Opium perfume oil" fill priority quality={80} sizes="100vw"
                className="object-cover" />
            </div>
          </Link>
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(14,6,18,0.55)_100%)]" />
          <div className="absolute top-0 inset-x-0 h-44 pointer-events-none bg-gradient-to-b from-[#0E0612]/85 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-56 pointer-events-none bg-gradient-to-t from-[#0E0612]/80 to-transparent" />
        </motion.div>

        {ctaDelay !== null && (
        <motion.div
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: ctaDelay, duration: 1, ease }}
          className="absolute bottom-8 md:bottom-14 inset-x-0 flex flex-col items-center gap-5 md:gap-6 z-20"
        >
          <Link href="/collections/all"
            className="border border-[#C8A97E]/60 text-[#F3E7D3] text-[10px] uppercase tracking-[0.36em] px-8 md:px-10 py-3.5 md:py-4 backdrop-blur-sm bg-[#15091C]/30 hover:bg-[#C8A97E] hover:text-[#15091C] hover:border-[#C8A97E] transition-colors duration-700">
            Discover the collection
          </Link>
          <div className="hidden md:block w-px h-12 bg-white/15 overflow-hidden pointer-events-none">
            <motion.div animate={{ y: [-48, 48] }} transition={{ repeat: Infinity, duration: 2.4, ease: 'linear' }} className="w-full h-1/2 bg-[#C8A97E]" />
          </div>
        </motion.div>
        )}
      </section>

      {/* PROMISES — slow marquee instead of four stranded labels */}
      <section className="marquee overflow-hidden border-b border-[#15091C]/10 bg-[#F9F7FA] py-5 md:py-6" aria-label="Our promises">
        <div className="marquee-track flex items-center">
          {[...PROMISES, ...PROMISES, ...PROMISES, ...PROMISES].map((t, i) => (
            <div key={i} className="flex items-center shrink-0">
              <span className="px-8 md:px-16 font-serif text-lg md:text-2xl text-[#15091C]/75 whitespace-nowrap">{t}</span>
              <span className="w-1 h-1 rotate-45 bg-[#C8A97E]" />
            </div>
          ))}
        </div>
      </section>

      {/* COLLECTIONS */}
      <section className="py-12 md:py-24">
        <div className="max-w-[1600px] mx-auto flex flex-col">
          <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={reveal}>
            <SectionHead title="The collections" />
          </motion.div>
          <ScrollProgress forId="car-collections" />

          <motion.div
            initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
            id="car-collections" className="flex md:flex-wrap md:justify-center gap-5 md:gap-16 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-pl-6 hide-scrollbar px-6 md:px-16 pb-2"
          >
            {collections.length > 0 ? collections.map(({ node }) => (
              <motion.div key={node.id} variants={reveal} className="shrink-0 snap-start w-[30vw] sm:w-[22vw] md:w-48">
                <Link href={`/collections/${node.handle}`} className="group flex flex-col items-center">
                  <div className="relative w-full aspect-square rounded-full overflow-hidden bg-[#EFEAF2] mb-4 md:mb-6 ring-1 ring-[#C8A97E]/0 group-hover:ring-[#C8A97E]/70 ring-offset-[6px] md:ring-offset-[10px] ring-offset-[#F9F7FA] transition-all duration-700 ease-luxe">
                    {node.image ? (
                      <Image src={node.image.url} alt={node.title} fill sizes="(max-width: 768px) 30vw, 192px"
                        className="object-cover transition-transform duration-[2s] ease-luxe group-hover:scale-110" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-serif text-3xl">{node.title.charAt(0)}</div>
                    )}
                  </div>
                  <span className="font-serif text-base sm:text-lg md:text-2xl text-center leading-tight text-[#15091C] group-hover:text-[#8a6d43] transition-colors duration-500">{node.title}</span>
                </Link>
              </motion.div>
            )) : (
              <p className="w-full text-center text-sm text-[#15091C]/50 py-6">Collections are being curated.</p>
            )}
          </motion.div>
        </div>
      </section>

      {/* THE ARCHIVE — product grid */}
      <section className="bg-white py-12 md:py-24 border-y border-[#15091C]/5">
        <div className="max-w-[1800px] mx-auto flex flex-col">
          <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={reveal}>
            <SectionHead title="The archive" link={{ href: '/collections/all', label: 'View all essences' }} />
          </motion.div>
          <ScrollProgress forId="car-archive" />

          <motion.div
            initial="hidden" whileInView="visible" viewport={vp} variants={stagger}
            id="car-archive" className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-x-4 md:gap-x-8 gap-y-12 md:gap-y-16 overflow-x-auto md:overflow-visible overscroll-x-contain snap-x snap-mandatory scroll-pl-6 hide-scrollbar px-6 md:px-16 pb-2"
          >
            {products.length > 0 ? products.map(({ node }) => {
              const price = parseFloat(node.priceRange.minVariantPrice.amount);
              const main = node.images?.edges?.[0]?.node?.url || '/simpblisslogoji.png';
              const alt = node.images?.edges?.[1]?.node?.url || main;
              return (
                <motion.div key={node.id} variants={reveal} className="group shrink-0 snap-start w-[68vw] sm:w-[44vw] md:w-auto">
                  <Link href={`/products/${node.handle}`} className="block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-[#F3EFF5] mb-4 md:mb-6">
                      <Image src={main} alt={node.title} fill sizes="(max-width: 768px) 68vw, 25vw"
                        className="object-cover mix-blend-multiply transition-all duration-[1.4s] ease-luxe md:group-hover:opacity-0 md:group-hover:scale-105" />
                      <Image src={alt} alt={`${node.title}, alternate view`} fill sizes="(max-width: 768px) 72vw, 25vw"
                        className="hidden md:block object-cover mix-blend-multiply absolute inset-0 opacity-0 scale-110 md:group-hover:opacity-100 md:group-hover:scale-100 transition-all duration-[1.6s] ease-luxe" />
                      <div className="hidden md:flex absolute inset-x-0 bottom-0 justify-center pb-7 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-700 ease-luxe">
                        <span className="text-[10px] uppercase tracking-[0.32em] text-[#15091C] bg-white/90 backdrop-blur px-7 py-3">View essence</span>
                      </div>
                    </div>
                    <div className="text-center">
                      <h3 className="font-serif text-xl md:text-[1.75rem] leading-tight text-[#15091C] mb-2 line-clamp-1 group-hover:text-[#8a6d43] transition-colors duration-500">{node.title}</h3>
                      <p className="text-[11px] tracking-[0.2em] text-[#15091C]/60 font-light">Perfume oil &nbsp;|&nbsp; ₹{inr.format(price)}</p>
                    </div>
                  </Link>
                </motion.div>
              );
            }) : (
              <p className="w-full text-center py-20 text-sm text-[#15091C]/50 col-span-4">New essences arriving soon.</p>
            )}
          </motion.div>
        </div>
      </section>

      <OccasionsSection items={groups.occasions} />

      {/* THE CRAFT — split */}
      <section className="bg-[#F9F7FA]">
        <div className="flex flex-col lg:flex-row lg:min-h-[78vh] max-w-[1800px] mx-auto">
          <div className="w-full lg:w-[44%] px-6 py-12 md:px-16 md:py-16 lg:px-24 flex flex-col justify-center order-2 lg:order-1">
            <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={stagger}>
              <motion.h2 variants={reveal} className="font-serif text-4xl sm:text-5xl md:text-7xl leading-[1] tracking-tight mb-5 md:mb-8">
                Slow by choice,<br />precise by nature.
              </motion.h2>
              <motion.p variants={reveal} className="font-light text-[15px] md:text-base text-[#15091C]/70 leading-[1.9] max-w-md">
                Crafted with age-old distillation, where the heart of the fragrance is the botanical itself, holding the pure scent of Indian heritage. No alcohol, no synthetics. Just enduring sillage.
              </motion.p>
              <motion.div variants={reveal} className="pt-7 md:pt-10">
                <Link href="/about" className="group inline-flex items-center gap-5 text-[10px] uppercase tracking-[0.32em] text-[#15091C]">
                  <span>Our process</span>
                  <span className="w-10 h-px bg-[#C8A97E] group-hover:w-20 transition-all duration-700 ease-luxe" />
                </Link>
              </motion.div>
            </motion.div>
          </div>
          <div className="w-full lg:w-[56%] relative h-[42svh] sm:h-[50svh] lg:h-auto order-1 lg:order-2 overflow-hidden bg-[#EFEAF2]">
            <Image src="/rightimg.webp" alt="SIMPBLISS ingredients and distillation" fill sizes="(max-width: 1024px) 100vw, 56vw"
              className="object-cover transition-transform duration-[5s] ease-luxe hover:scale-[1.04]" />
          </div>
        </div>
      </section>

      {/* RARE BOTANICALS — dark chapter */}
      <section className="py-12 md:py-24 bg-[#15091C] text-white relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] md:w-[900px] md:h-[900px] bg-[#C8A97E]/[0.06] blur-[100px] md:blur-[140px] rounded-full pointer-events-none" />
        <div className="max-w-[1600px] mx-auto px-6 md:px-16 relative z-10 flex flex-col">
          <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
            className="flex flex-col md:flex-row md:items-end justify-between gap-3 md:gap-8 mb-7 md:mb-14 pb-6 md:pb-8 border-b border-white/10">
            <h2 className="font-serif text-4xl sm:text-5xl md:text-7xl leading-[0.95] tracking-tight">The rare botanicals</h2>
            <p className="text-sm text-white/55 font-light max-w-sm leading-[1.9]">
              Sourced directly from growers across India and aged to maturity before distillation.
            </p>
          </motion.div>

          <ScrollProgress forId="car-botanicals" dark inset={false} />
          <div id="car-botanicals" className="flex md:grid md:grid-cols-3 gap-4 md:gap-8 overflow-x-auto md:overflow-visible overscroll-x-contain snap-x snap-mandatory scroll-pl-0 hide-scrollbar -mx-6 px-6 md:mx-0 md:px-0">
            {BOTANICALS.map((item) => (
              <div key={item.title} className="group relative aspect-[3/4] w-[74vw] sm:w-[48vw] md:w-auto shrink-0 snap-start overflow-hidden bg-black/40">
                <Image src={item.img} alt={item.title} fill sizes="(max-width: 768px) 74vw, 33vw"
                  className="object-cover opacity-70 group-hover:opacity-45 group-hover:scale-[1.06] transition-all duration-[2.5s] ease-luxe" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#15091C] via-[#15091C]/30 to-transparent" />
                <div className="absolute inset-3 md:inset-5 border border-[#C8A97E]/0 group-hover:border-[#C8A97E]/40 transition-colors duration-1000 pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-6 md:p-10">
                  <h3 className="font-serif text-3xl md:text-[2.6rem] leading-none mb-3 md:mb-4">{item.title}</h3>
                  <p className="text-[13px] font-light text-white/65 leading-[1.8] md:opacity-0 md:translate-y-2 md:group-hover:opacity-100 md:group-hover:translate-y-0 transition-all duration-1000 ease-luxe max-w-xs">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <NotesSection items={groups.notes} />

      <StrengthSection items={groups.strength} />

      {/* PRESS QUOTE */}
      <section className="py-14 md:py-24 bg-[#F9F7FA] border-b border-[#15091C]/5">
        <motion.figure initial="hidden" whileInView="visible" viewport={vp} variants={reveal}
          className="max-w-[1000px] mx-auto px-6 md:px-12 text-center">
          <div className="gold-line w-20 md:w-24 mx-auto mb-7 md:mb-10" />
          <blockquote className="font-serif text-2xl sm:text-3xl md:text-5xl leading-[1.4] md:leading-[1.35] text-[#15091C]">
            &ldquo;{PRESS.quote}&rdquo;
          </blockquote>
          <figcaption className="mt-7 md:mt-10 text-[10px] uppercase tracking-[0.4em] text-[#15091C]/70">{PRESS.source}</figcaption>
        </motion.figure>
      </section>

      {/* SCENT FINDER CTA */}
      <section className="bg-[#0E0612] text-white py-16 md:py-28 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,28,71,0.55),transparent_70%)] pointer-events-none" />
        <motion.div initial="hidden" whileInView="visible" viewport={vp} variants={stagger} className="max-w-[900px] mx-auto relative z-10">
          <motion.h2 variants={reveal} className="font-serif text-4xl sm:text-5xl md:text-8xl leading-[0.98] tracking-tight mb-5 md:mb-8">Unsure of your signature note?</motion.h2>
          <motion.p variants={reveal} className="font-light text-base text-white/65 leading-[1.9] max-w-lg mx-auto mb-8 md:mb-10">
            Answer a few questions and we will guide you to the oil that suits your mood and your skin.
          </motion.p>
          <motion.div variants={reveal}>
            <Link href="/scent-finder"
              className="inline-block border border-[#C8A97E]/70 text-[#F3E7D3] text-[10px] uppercase tracking-[0.36em] px-10 md:px-12 py-4 md:py-5 hover:bg-[#C8A97E] hover:text-[#15091C] transition-colors duration-700">
              Find my scent
            </Link>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
}
