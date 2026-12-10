'use client';

// Small helpers of Tytuł: the window's width, the size of the list's words, a word that fits a line.

import React, { useEffect, useLayoutEffect, useState } from 'react';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** A media query; false on the server and at the first paint. */
export function useMedia(query: string): boolean {
  const [on, setOn] = useState(false);
  useIso(() => {
    const q = window.matchMedia(query);
    const set = () => setOn(q.matches);
    set();
    q.addEventListener('change', set);
    return () => q.removeEventListener('change', set);
  }, [query]);
  return on;
}

/**
 * The list's words are as large as the box allows: every row fits the height, the widest word fits
 * `share` of the width. Writes `--ws` on the box (no re-render). Labels are measured at 100 px in a
 * hidden copy with the same class; `own` gets its own smaller size when it alone is much wider.
 */
export function useWordSize(box: React.RefObject<HTMLElement>, measure: React.RefObject<HTMLElement>, opts: { rows: number; share: number; max: number; min: number; rowHeight: number; key: string; fixedHeight?: number }): void {
  const { rows, share, max, min, rowHeight, key, fixedHeight } = opts;
  useIso(() => {
    const el = box.current;
    const m = measure.current;
    if (!el || !m) return;
    const fit = () => {
      const spans = Array.from(m.children) as HTMLElement[];
      const widths = spans.map((s) => s.getBoundingClientRect().width / 100);
      const own = spans.findIndex((s) => s.dataset.own !== undefined);
      const others = widths.filter((_, i) => i !== own);
      const widest = Math.max(0.1, ...others);
      const cs = getComputedStyle(el);
      const h = fixedHeight ?? el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const byHeight = h / Math.max(1, rows) / rowHeight;
      const byWidth = (w * share) / widest;
      const size = Math.max(min, Math.min(max, byHeight, byWidth));
      el.style.setProperty('--ws', `${size.toFixed(1)}px`);
      if (own >= 0) el.style.setProperty('--ws-own', String(Math.min(1, (widest * 1.08) / Math.max(0.1, widths[own]))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => ro.disconnect();
  }, [box, measure, rows, share, max, min, rowHeight, key, fixedHeight]);
}

/** Sets the font size of `el` so that its one line fits `width`, between min and max. */
export function fitLine(el: HTMLElement, width: number, max: number, min: number): void {
  el.style.fontSize = `${max}px`;
  const w = el.scrollWidth;
  if (w > width && w > 0) el.style.fontSize = `${Math.max(min, Math.floor((max * width) / w))}px`;
}
