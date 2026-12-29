'use client';

// The live state of the tournament in the frame (ADR-16). The page comes from a cache and holds the
// state it was drawn with; while a match is played or about to start, and the window is looked at,
// the browser asks the live endpoint every quarter of a minute, and draws the page again once
// something changed. At any other time it asks for nothing. `useLive` is for whatever shows a live
// match outside the page itself (the phone's bar, WP-09h).

import { useRouter } from 'next/navigation';
import { createContext, startTransition, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { askIn, liveKey, type Ahead, type LiveState } from '../domain/live';

const EVERY = 15_000;
const NOTHING: LiveState = { matches: [], next: null };
const LiveContext = createContext<LiveState>(NOTHING);
const NOTHING_AHEAD: Ahead = { closes: null, matches: [] };
const AheadContext = createContext<Ahead>(NOTHING_AHEAD);

/** What is live now: from the page, then from the last answer. */
export const useLive = (): LiveState => useContext(LiveContext);

/** What is ahead, from the page: it changes with the page, which is drawn again when the next start changes. */
export const useAhead = (): Ahead => useContext(AheadContext);

async function ask(tournamentId: string): Promise<LiveState | null> {
  try {
    const r = await fetch(`/api/v1/live?tournamentId=${encodeURIComponent(tournamentId)}`);
    return r.ok ? ((await r.json()) as LiveState) : null;
  } catch {
    return null; // Offline, or the endpoint is down: the page stays as it was drawn.
  }
}

/** `state`: what the page was drawn with (the server's). */
export function LiveProvider({ tournamentId, state, ahead = NOTHING_AHEAD, children }: { tournamentId: string; state: LiveState; ahead?: Ahead; children: ReactNode }) {
  const router = useRouter();
  const drawn = liveKey(state);
  // An answer counts only over the page it was asked for: a page drawn since then knows better.
  const [answer, setAnswer] = useState<{ over: string; state: LiveState } | null>(null);
  const now = answer?.over === drawn ? answer.state : state;
  // Drawn again once for each change, not every time while the page's cache still holds the old state.
  const asked = useRef<string | null>(null);
  const latest = useRef(now);
  latest.current = now;

  useEffect(() => {
    let timer = 0;
    let stop = false;
    const plan = (least: number) => {
      window.clearTimeout(timer);
      const wait = askIn(latest.current, Date.now());
      if (stop || wait === null || document.hidden) return;
      timer = window.setTimeout(look, Math.max(wait, least));
    };
    const look = async () => {
      const found = await ask(tournamentId);
      if (stop) return;
      if (found) {
        latest.current = found;
        setAnswer({ over: drawn, state: found });
        const key = liveKey(found);
        if (key !== drawn && asked.current !== key) { asked.current = key; startTransition(() => router.refresh()); }
      }
      plan(EVERY);
    };
    // Nothing is asked while the window is hidden; at once when it is looked at again.
    const onShow = () => plan(0);
    plan(EVERY);
    document.addEventListener('visibilitychange', onShow);
    return () => { stop = true; window.clearTimeout(timer); document.removeEventListener('visibilitychange', onShow); };
  }, [tournamentId, drawn, router]);

  return <LiveContext.Provider value={now}><AheadContext.Provider value={ahead}>{children}</AheadContext.Provider></LiveContext.Provider>;
}
