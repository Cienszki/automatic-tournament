'use client';

// Something that scrolls sideways, with a soft edge only on a side that has more to see: the folder
// tabs, who played whom on a phone, a bracket or a Swiss chart wider than its window.

import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react';

/** Marks the sides that have more to see (`data-more-start`, `data-more-end`), for the soft edges. */
export function useScrollEdges(ref: RefObject<HTMLElement | null>): () => void {
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    // What is only cut off (a glow in the page's margin) is not there to scroll to.
    const max = ['clip', 'hidden'].includes(getComputedStyle(el).overflowX) ? 0 : el.scrollWidth - el.clientWidth;
    el.toggleAttribute('data-more-start', el.scrollLeft > 1);
    el.toggleAttribute('data-more-end', max - el.scrollLeft > 1);
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    watch?.observe(el);
    if (el.firstElementChild) watch?.observe(el.firstElementChild);
    return () => { watch?.disconnect(); el.removeEventListener('scroll', update); };
  }, [ref, update]);
  return update;
}

export function ScrollEdges({ className, style, children }: { className: string; style?: CSSProperties; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollEdges(ref);
  return <div ref={ref} className={`site-fade ${className}`} style={style}>{children}</div>;
}
