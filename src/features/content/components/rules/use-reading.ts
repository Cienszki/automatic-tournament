'use client';

import { useEffect, useState, type RefObject } from 'react';

/** The section under the reader's eyes (its place in the rulebook), so the contents can mark it. */
export function useReading(root: RefObject<HTMLElement | null>): number {
  const [reading, setReading] = useState(0);
  useEffect(() => {
    let frame = 0;
    const look = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const heads = [...(root.current?.querySelectorAll('[data-section]') ?? [])];
        // At the top it is the first one, however short.
        if (window.scrollY <= 0) { setReading(0); return; }
        const below = heads.findIndex((h) => h.getBoundingClientRect().top > window.innerHeight * 0.3);
        const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
        setReading(end ? heads.length - 1 : Math.max(0, (below < 0 ? heads.length : below) - 1));
      });
    };
    look();
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('resize', look); cancelAnimationFrame(frame); };
  }, [root]);
  return reading;
}
