import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// PROTOTYPE ONLY (the navigation prototype's match preparation, WP-98). On this machine the tool's own
// addresses need production's Firestore, so the public site answers instead: the same public GETs any
// visitor's browser sends, read and never written. Answers 404 outside `next dev`.
const LIVE = 'https://dota2inhouse.pl/api/draft-prep/';
const KNOWN = new Set(['context', 'history', 'meta', 'heroes', 'matchups', 'search', 'resolve']);
const KEEP_MS = 15 * 60_000;
const kept = new Map<string, { at: number; body: Promise<string> }>();

async function read(url: string): Promise<string> {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
}

export async function GET(request: Request, { params }: { params: Promise<{ what: string }> }) {
  if (process.env.NODE_ENV !== 'development') return new NextResponse(null, { status: 404 });
  const { what } = await params;
  if (!KNOWN.has(what)) return new NextResponse(null, { status: 404 });
  const url = `${LIVE}${what}${new URL(request.url).search}`;
  let hit = kept.get(url);
  if (!hit || Date.now() - hit.at > KEEP_MS) {
    hit = { at: Date.now(), body: read(url) };
    hit.body.catch(() => kept.delete(url));
    kept.set(url, hit);
  }
  try { return new NextResponse(await hit.body, { headers: { 'content-type': 'application/json' } }); }
  catch (err) { return NextResponse.json({ error: err instanceof Error ? err.message : 'failed' }, { status: 502 }); }
}
