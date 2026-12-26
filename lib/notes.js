// lib/notes.js — turns a product's note text ("Bergamot, Pink Pepper") into tiers.
// Each note is plain text; a one-line description is added when your Shopify note
// library (`fragrance_note`) or the built-in list has one for that note.
import { NOTE_LEVELS } from './brandContent';
import { noteKey } from './brandData';
import { localNote } from './noteImages';

export function splitNotes(text = '') {
  return String(text).split(/[,;\n|]+/).map((s) => s.replace(/^[-\u2022*\s]+/, '').trim()).filter(Boolean);
}

export function buildNoteTiers(notes = {}, library = []) {
  const byKey = new Map();
  library.forEach((n) => byKey.set(noteKey(n.name), n));
  const find = (name) => {
    const k = noteKey(name);
    return byKey.get(k) || byKey.get(k.replace(/s$/, '')) || byKey.get(`${k}s`) || null;
  };

  return NOTE_LEVELS
    .map((lvl) => ({
      key: lvl.key,
      icon: lvl.icon,
      title: lvl.title,
      caption: lvl.caption,
      items: splitNotes(notes[lvl.key]).map((name) => ({
        name,
        description: find(name)?.description || localNote(name)?.blurb || '', // Shopify first, then built-in
      })),
    }))
    .filter((t) => t.items.length > 0);
}
