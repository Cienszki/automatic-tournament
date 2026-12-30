'use client';

// A drawing's rounds on a phone: one at a time, moved by a swipe or by the row of their names over
// it, which starts with Górna, Dolna and Finał in a double bracket. It opens at the round that is
// played now, or at the final once all is over. On a computer the same rounds are the drawing itself
// and this row is not shown. The drawing beside it is the server's (`.pg`, its rounds `.pg-page`).

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ScrollEdges } from '@/ui/scroll-edges';
import './rounds.css';

export interface RoundPage { name: string; /** The part of a double bracket it belongs to, by its word. */ part?: string; /** Where its part opens. */ now?: boolean }

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const scrolls = (el: HTMLElement) => getComputedStyle(el).overflowX === 'auto';

/** Before the first paint of a page from the server: straight to its round. */
const openAt = (start: number) => `(function(b){var r=b&&b.querySelector('.pg'),p=r&&r.querySelectorAll('.pg-page')[${start}];if(p)r.scrollLeft=p.offsetLeft})(document.currentScript.parentElement)`;
export const RoundsStart = ({ start }: { start: number }) => (start > 0 ? <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: openAt(start) }} /> : null);

function useSwipe(start: number) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start);
  const current = useRef(start);
  const drawing = useCallback(() => row.current?.parentElement?.querySelector<HTMLElement>('.pg') ?? null, []);
  const pages = useCallback(() => [...drawing()?.querySelectorAll<HTMLElement>('.pg-page') ?? []], [drawing]);
  // The page is as high as the round that is shown, not as the longest one.
  const fit = useCallback(() => {
    const el = drawing();
    const page = pages()[current.current];
    if (el && page) el.style.height = scrolls(el) ? `${page.offsetHeight + 6}px` : '';
  }, [drawing, pages]);
  useBrowserLayoutEffect(() => {
    const el = drawing();
    if (!el) return;
    const place = () => { if (scrolls(el)) el.scrollLeft = pages()[current.current]?.offsetLeft ?? 0; fit(); };
    place();
    let width = el.clientWidth;
    const onScroll = () => {
      if (!scrolls(el) || el.clientWidth !== width) return;
      const near = pages().map((p) => Math.abs(p.offsetLeft - el.scrollLeft));
      const next = near.indexOf(Math.min(...near));
      if (next >= 0 && next !== current.current) { current.current = next; setAt(next); fit(); }
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; place(); } });
    watch?.observe(el);
    return () => { watch?.disconnect(); el.removeEventListener('scroll', onScroll); };
  }, [drawing, pages, fit]);
  const go = (i: number) => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    drawing()?.scrollTo({ left: pages()[i]?.offsetLeft ?? 0, behavior: calm ? 'auto' : 'smooth' });
  };
  // The name of the round that is shown stays in the middle of its row.
  useEffect(() => {
    const name = row.current?.querySelector<HTMLElement>('.pg-names [aria-current]');
    const strip = name?.closest<HTMLElement>('.pg-names');
    if (name && strip) strip.scrollLeft = name.offsetLeft - (strip.clientWidth - name.offsetWidth) / 2;
  }, [at]);
  return { row, at, go };
}

export function Rounds({ pages, start, label }: { pages: readonly RoundPage[]; start: number; label: string }) {
  const { row, at, go } = useSwipe(start);
  const parts = [...new Set(pages.flatMap((p) => p.part ?? []))];
  const part = pages[at]?.part;
  const shown = pages.flatMap((p, i) => (p.part === part ? [{ ...p, i }] : []));
  const opens = (name: string) => { const of = pages.flatMap((p, i) => (p.part === name ? [{ ...p, i }] : [])); return (of.find((p) => p.now) ?? of[0]).i; };
  return (
    <div ref={row} role="group" aria-label={label} className="pg-nav">
      {parts.length > 1 && (
        <div className="pg-parts">
          {parts.map((name) => <button key={name} type="button" aria-current={name === part || undefined} onClick={() => go(opens(name))}>{name}</button>)}
        </div>
      )}
      <ScrollEdges className="pg-names">
        <div data-alone={parts.length > 1 && shown.length < 2 ? '' : undefined}>
          {shown.map((p) => <button key={p.i} type="button" aria-current={p.i === at || undefined} onClick={() => go(p.i)}>{p.name}</button>)}
        </div>
      </ScrollEdges>
    </div>
  );
}
