'use client';

// One font size for several names that stand side by side (the two teams of the moment): the largest
// size at which every one of them fits its own box in at most `lines` lines, breaking only between words.
// A single word too long even at `min` makes the size go lower still, never a break inside the word.

import { useCallback, useLayoutEffect, useRef } from 'react';

const FLOOR = 8;

export function useSharedFit(texts: readonly string[], { max, min, lines = 2, lineHeight = 1.1 }: { max: number; min: number; lines?: number; lineHeight?: number }) {
  const els = useRef<(HTMLElement | null)[]>([]);
  const key = texts.join('\u0000');
  useLayoutEffect(() => {
    const list = () => els.current.slice(0, texts.length).filter((e): e is HTMLElement => !!e);
    const fits = (el: HTMLElement, px: number) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= Math.ceil(px * lineHeight * lines) + 2;
    const best = (el: HTMLElement): number => {
      const at = (px: number) => { el.style.fontSize = `${px}px`; return fits(el, px); };
      if (at(max)) return max;
      // Between min and max when min fits; below min, down to the floor, only for a word too long.
      let [lo, hi] = at(min) ? [min, max] : [FLOOR, min];
      if (lo === FLOOR && !at(FLOOR)) return FLOOR;
      while (hi - lo > 0.5) { const mid = (lo + hi) / 2; if (at(mid)) lo = mid; else hi = mid; }
      return lo;
    };
    const fit = () => {
      const all = list();
      if (!all.length || all.some((el) => !el.clientWidth)) return;
      for (const el of all) { el.style.lineHeight = String(lineHeight); el.style.overflowWrap = 'normal'; el.style.wordBreak = 'normal'; }
      const size = Math.min(...all.map(best));
      for (const el of all) el.style.fontSize = `${size}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    for (const el of list()) ro.observe(el.parentElement ?? el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the texts
  }, [key, max, min, lines, lineHeight]);
  return useCallback((i: number) => (el: HTMLElement | null) => { els.current[i] = el; }, []);
}
