"use client";
import { useRef, useState } from 'react';

// "Write a review": saved in Shopify as a draft, shown after you approve it.
export default function ReviewForm({ productId, productTitle }) {
  const startedAt = useRef(Date.now());
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [name, setName] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) { setState({ status: 'error', message: 'Please choose a star rating.' }); return; }
    setState({ status: 'sending', message: '' });
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, rating, name, title, body, website, startedAt: startedAt.current }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) setState({ status: 'ok', message: 'Thank you! Your review will appear once it has been approved.' });
      else setState({ status: 'error', message: json.error || 'Something went wrong. Please try again.' });
    } catch (err) {
      setState({ status: 'error', message: 'Network problem. Please try again.' });
    }
  };

  if (state.status === 'ok') {
    return <p role="status" className="text-[15px] text-[#2f6b45] py-4">{state.message}</p>;
  }

  const field = 'w-full bg-transparent border-0 border-b border-[#15091C]/25 focus:border-[#C8A97E] focus:ring-0 outline-none rounded-none py-3 text-[15px] text-[#15091C] placeholder:text-[#15091C]/60 transition-colors duration-500';
  const shown = hover || rating;

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <p className="font-serif text-2xl md:text-3xl text-[#15091C]">Review {productTitle}</p>

      <div>
        <p id="rate-label" className="text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-2">Your rating</p>
        <div role="radiogroup" aria-labelledby="rate-label" className="flex gap-1.5" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} className="p-1">
              <svg width="28" height="28" viewBox="0 0 20 20" fill={n <= shown ? '#C8A97E' : 'none'} stroke={n <= shown ? '#C8A97E' : 'rgba(21,9,28,0.35)'} strokeWidth="1.2" aria-hidden="true">
                <path d="M10 1.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L10 15l-5.3 3 1.1-6L1.4 7.8l6-.8L10 1.5z" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="r-name" className="block text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-1">Your name</label>
        <input id="r-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" className={field} placeholder="Name" required />
      </div>
      <div>
        <label htmlFor="r-title" className="block text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-1">Headline (optional)</label>
        <input id="r-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className={field} placeholder="Sum it up in a few words" />
      </div>
      <div>
        <label htmlFor="r-body" className="block text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-1">Your review</label>
        <textarea id="r-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1500} rows={4} className={`${field} resize-y`} placeholder="How does it smell, wear and last?" required />
        <p className="text-[12px] text-[#15091C]/60 mt-1.5 text-right">{body.length}/1500</p>
      </div>

      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" disabled={state.status === 'sending'} className="bg-[#15091C] text-white text-[11px] uppercase tracking-[0.32em] px-9 py-4 hover:bg-[#C8A97E] hover:text-[#15091C] disabled:opacity-50 transition-colors duration-500">
          {state.status === 'sending' ? 'Sending' : 'Submit review'}
        </button>
        {state.message && <p role="status" className="text-[13px] text-[#a4452c]">{state.message}</p>}
      </div>
    </form>
  );
}
