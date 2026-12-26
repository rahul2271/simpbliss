"use client";
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

// Floating WhatsApp chat button, bottom right on every page.
// Number: NEXT_PUBLIC_WHATSAPP_NUMBER in .env.local (country code + number, e.g. 919210303276).
const NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '919210303276').replace(/\D/g, '');

export default function WhatsAppButton() {
  const pathname = usePathname();
  const [href, setHref] = useState(`https://wa.me/${NUMBER}`);

  // Pre-fill the message: on a product page it names the product and links to it
  useEffect(() => {
    const t = setTimeout(() => {
      const onProduct = /^\/products\//.test(window.location.pathname);
      const name = document.title.split('|')[0].trim();
      const text = onProduct
        ? `Hi SIMPBLISS, I have a question about ${name}: ${window.location.origin}${window.location.pathname}`
        : 'Hi SIMPBLISS, I need some help.';
      setHref(`https://wa.me/${NUMBER}?text=${encodeURIComponent(text)}`);
    }, 400);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
      className="wa-float group fixed right-4 md:right-6 bottom-5 md:bottom-6 z-40 flex items-center gap-3">
      <span className="hidden md:block opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-500 bg-[#15091C] text-white text-[11px] uppercase tracking-[0.22em] px-4 py-2.5 shadow-lg pointer-events-none">Chat with us</span>
      <span className="relative w-14 h-14 rounded-full bg-[#1fa855] shadow-[0_10px_30px_rgba(31,168,85,0.45)] hover:scale-105 transition-transform duration-500 flex items-center justify-center">
        <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
          <path fill="#fff" d="M16 6.2c-5.4 0-9.8 4.4-9.8 9.8 0 1.9.5 3.7 1.5 5.2L6.2 25.8l4.8-1.3c1.5.9 3.2 1.4 5 1.4 5.4 0 9.8-4.4 9.8-9.8S21.4 6.2 16 6.2z" />
          <path fill="#1fa855" transform="translate(-0.4 -0.4)" d="M12.3 11.2c.3-.5 1-.6 1.4-.2l1.3 1.7c.3.4.3.9 0 1.3l-.6.8c.8 1.5 2 2.7 3.6 3.5l.8-.6c.4-.3.9-.3 1.3 0l1.7 1.3c.4.4.3 1.1-.2 1.4-.8.6-1.9.8-2.9.6-3.9-.8-6.5-3.4-7.3-7.3-.2-1 .1-2.1.9-2.5z" />
        </svg>
      </span>
    </a>
  );
}
