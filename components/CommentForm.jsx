"use client";
import { useRef, useState } from 'react';

export default function CommentForm({ articleKey }) {
  const startedAt = useRef(Date.now());
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState(''); // honeypot: real visitors never see or fill this
  const [state, setState] = useState({ status: 'idle', message: '' });

  const submit = async (e) => {
    e.preventDefault();
    setState({ status: 'sending', message: '' });
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ article: articleKey, name, comment, website, startedAt: startedAt.current }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setName(''); setComment('');
        setState({ status: 'ok', message: 'Thank you. Your comment will appear once it has been approved.' });
      } else {
        setState({ status: 'error', message: json.error || 'Something went wrong. Please try again.' });
      }
    } catch (err) {
      setState({ status: 'error', message: 'Network problem. Please try again.' });
    }
  };

  const field = 'w-full bg-transparent border-0 border-b border-[#15091C]/25 focus:border-[#C8A97E] focus:ring-0 outline-none rounded-none py-3 text-[15px] text-[#15091C] placeholder:text-[#15091C]/60 transition-colors duration-500';

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      <div>
        <label htmlFor="c-name" className="block text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-1">Your name</label>
        <input id="c-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" className={field} placeholder="Name" required />
      </div>
      <div>
        <label htmlFor="c-text" className="block text-[11px] uppercase tracking-[0.26em] text-[#15091C]/70 mb-1">Your comment</label>
        <textarea id="c-text" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1500} rows={4} className={`${field} resize-y`} placeholder="Share your thoughts" required />
        <p className="text-[12px] text-[#15091C]/60 mt-1.5 text-right">{comment.length}/1500</p>
      </div>
      {/* honeypot */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" disabled={state.status === 'sending'} className="bg-[#15091C] text-white text-[11px] uppercase tracking-[0.32em] px-9 py-4 hover:bg-[#C8A97E] hover:text-[#15091C] disabled:opacity-50 transition-colors duration-500">
          {state.status === 'sending' ? 'Posting' : 'Post comment'}
        </button>
        {state.message && <p role="status" className={`text-[13px] ${state.status === 'ok' ? 'text-[#2f6b45]' : 'text-[#a4452c]'}`}>{state.message}</p>}
      </div>
    </form>
  );
}
