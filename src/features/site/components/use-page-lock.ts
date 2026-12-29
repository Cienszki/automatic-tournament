'use client';

// The page under an open sheet or match does not scroll. Its scrollbar goes, and while it is gone its
// place is kept (only on a page that had one), so nothing moves when something opens or closes. The
// classes' rules are in site.css.

import { useEffect, useLayoutEffect } from 'react';

export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** How many things lock the page now: a sheet may stand on another. */
let locks = 0;

/** `when`: asked once, as the component appears. */
export function usePageLock(when: () => boolean = () => true): void {
  useBrowserLayoutEffect(() => {
    if (!when()) return;
    const root = document.documentElement;
    // Asked of the bar itself: one that lies over the page (a phone's) takes no place.
    if (locks === 0 && window.innerWidth > root.clientWidth) root.classList.add('site-held');
    root.classList.add('site-locked');
    locks += 1;
    return () => {
      locks -= 1;
      if (locks === 0) root.classList.remove('site-locked', 'site-held');
    };
  }, []);
}
