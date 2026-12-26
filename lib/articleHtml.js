// lib/articleHtml.js — tidies the HTML coming from Shopify's blog editor.
const strip = (h = '') => String(h).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const slug = (t) => t.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'section';

export function prepareArticle(html = '') {
  let h = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')                    // never run scripts from content
    .replace(/<(?!iframe|video)([a-z][a-z0-9]*)([^>]*?)\sstyle="[^"]*"([^>]*)>/gi, '<$1$2$3>') // drop editor inline styles (keeps the design consistent)
    .replace(/<h1(\s|>)/gi, '<h2$1').replace(/<\/h1>/gi, '</h2>');   // the page title is the only h1

  const toc = [];
  const used = new Map();
  h = h.replace(/<(h2|h3)([^>]*)>([\s\S]*?)<\/\1>/gi, (m, tag, attrs, inner) => {
    const text = strip(inner);
    if (!text) return m;
    let id = (attrs.match(/\sid="([^"]+)"/i) || [])[1];
    if (!id) {
      const base = slug(text);
      const n = used.get(base) || 0;
      used.set(base, n + 1);
      id = n ? `${base}-${n + 1}` : base;
      attrs += ` id="${id}"`;
    }
    toc.push({ id, text, level: tag.toLowerCase() === 'h2' ? 2 : 3 });
    return `<${tag}${attrs}>${inner}</${tag}>`;
  });

  const words = strip(h).split(' ').filter(Boolean).length;
  return { html: h, toc, minutes: Math.max(1, Math.round(words / 200)) };
}
