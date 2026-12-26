import { NextResponse } from 'next/server';
import { submitReview } from '../../../lib/reviewsServer';

export async function POST(request) {
  // only accept posts coming from our own pages
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ ok: false, error: 'Not allowed.' }, { status: 403 });

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 6000) return NextResponse.json({ ok: false, error: 'Review is too long.' }, { status: 413 });
    input = JSON.parse(raw);
  } catch (e) {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const { status, body } = await submitReview(input, ip);
  return NextResponse.json(body, { status });
}
