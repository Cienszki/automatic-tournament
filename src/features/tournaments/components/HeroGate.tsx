'use client';

// The full-screen loading screen, kept only where the owner wants it as a design element: over the
// home page's hero on the first page of a visit, until every hero video shows a frame. It never
// stays longer than HERO_GATE_MAX_MS, even before the page's JavaScript runs (a CSS animation hides
// it), it is not shown when the hero has no video (that content is ready at once), and it does not
// come back when the visitor moves between pages or tournaments.

import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { LoadingScreen } from '@/components/ui/LoadingScreen';
import { HeroMediaGateProvider } from '@/context/HeroMediaGateContext';

/** The longest the gate covers the hero. */
export const HERO_GATE_MAX_MS = 1200;
const FADE_MS = 400;

/** Set once the first page of the visit is on screen; the gate never opens after that. */
let firstPageShown = false;

export function HeroGate({ videos, children }: { videos: string[]; children: ReactNode }) {
  // The server cannot know whether this is the first page of the visit, but the first render in
  // the browser hydrates that very page, so both start from the same answer.
  const [gated] = useState(() => videos.length > 0 && (typeof window === 'undefined' || !firstPageShown));
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  const [gone, setGone] = useState(!gated);
  const signal = useCallback((src: string) => setReady((prev) => (prev.has(src) ? prev : new Set(prev).add(src))), []);
  const leaving = !gated || videos.every((src) => ready.has(src));

  useEffect(() => { firstPageShown = true; }, []);
  useEffect(() => {
    if (!gated) return;
    const timer = setTimeout(() => setGone(true), leaving ? FADE_MS : HERO_GATE_MAX_MS + FADE_MS);
    return () => clearTimeout(timer);
  }, [gated, leaving]);

  // The animation ends the gate at the cap even without JavaScript. It stays on when the videos are
  // ready, so a signal that comes after the cap cannot bring a hidden gate back for its fade.
  const capped: CSSProperties = { animation: `hero-gate-out ${FADE_MS}ms ease ${HERO_GATE_MAX_MS}ms forwards` };
  return (
    <HeroMediaGateProvider value={signal}>
      {children}
      {!gone && (
        <div style={capped} className="relative z-[60]" onAnimationEnd={(e) => e.target === e.currentTarget && setGone(true)}>
          <LoadingScreen isLeaving={leaving} />
        </div>
      )}
    </HeroMediaGateProvider>
  );
}
