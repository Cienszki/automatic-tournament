'use client';

// Text that shrinks until it fits its box, never cut.

import { useLayoutEffect, useRef } from 'react';

/**
 * Largest font size between `min` and `max` px at which the text fits its box's width in at most
 * `lines` lines (and `maxHeight` px), without breaking words. Only when even `min` is too big may a word break.
 * Returns a ref for a block element; the size is set on the element directly.
 */
export function useFitText<T extends HTMLElement>(text: string, max: number, min: number, lines = 1, lineHeight = 1.05, maxHeight = Infinity) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fits = (px: number) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= Math.min(maxHeight, Math.ceil(px * lineHeight * lines) + 2);
    const fit = () => {
      if (!el.clientWidth) return;
      // With reduced motion the frame gives every change of size a millisecond (site.css): measured inside it, the
      // text still has its old size, and every size looks too large.
      const { transitionProperty } = el.style;
      el.style.transitionProperty = 'none';
      search();
      void el.offsetWidth;
      el.style.transitionProperty = transitionProperty;
    };
    const search = () => {
      el.style.lineHeight = String(lineHeight);
      el.style.overflowWrap = 'normal';
      el.style.fontSize = `${max}px`;
      if (fits(max)) return;
      let lo = min, hi = max;
      while (hi - lo > 0.5) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = `${mid}px`;
        if (fits(mid)) lo = mid; else hi = mid;
      }
      el.style.fontSize = `${lo}px`;
      if (!fits(lo)) el.style.overflowWrap = 'anywhere';
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el.parentElement ?? el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [text, max, min, lines, lineHeight, maxHeight]);
  return ref;
}
