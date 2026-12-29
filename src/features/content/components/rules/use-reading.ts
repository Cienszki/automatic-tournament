'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/** What a visitor scrolls with. A drag of the page's own scroll bar is a press on the root element. */
const BY_HAND = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;

/**
 * The section under the reader's eyes (its place in the rulebook), so the contents can mark it.
 * `choose` marks the one the visitor went to: a short one never reaches the reading line, so it
 * stays marked, whatever the page scrolls by itself, until the visitor scrolls.
 */
export function useReading(root: RefObject<HTMLElement | null>): { reading: number; choose: (index: number) => void } {
  const [reading, setReading] = useState(0);
  const chosen = useRef<number | null>(null);
  const choose = useCallback((index: number) => { chosen.current = index; setReading(index); }, []);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (chosen.current !== null) return;
        const heads = [...(root.current?.querySelectorAll('[data-section]') ?? [])];
        // At the top it is the first one, however short.
        if (window.scrollY <= 0) { setReading(0); return; }
        const below = heads.findIndex((h) => h.getBoundingClientRect().top > window.innerHeight * 0.3);
        const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        setReading(end ? heads.length - 1 : Math.max(0, (below < 0 ? heads.length : below) - 1));
      });
    };
    const byHand = (e: Event) => { if (e.type !== 'pointerdown' || e.target === document.documentElement) chosen.current = null; };
    look();
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    for (const type of BY_HAND) window.addEventListener(type, byHand, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', look);
      window.removeEventListener('resize', look);
      for (const type of BY_HAND) window.removeEventListener(type, byHand, { capture: true });
    };
  }, [root]);
  return { reading, choose };
}
