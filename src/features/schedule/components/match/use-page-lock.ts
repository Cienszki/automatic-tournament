'use client';

// The page under an open match does not scroll. Its scrollbar goes, and while it is gone its place is
// kept (only on a page that had one), so nothing moves when a match opens or closes. The classes'
// rules are the frame's (features/site/components/site.css).

import { useEffect, useLayoutEffect, type RefObject } from 'react';

export const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function usePageLock(sheet: RefObject<HTMLElement>): void {
  useBrowserLayoutEffect(() => {
    if (!sheet.current?.querySelector('.msheet-head')) return;
    const root = document.documentElement;
    // Asked of the bar itself: one that lies over the page (a phone's) takes no place.
    if (window.innerWidth > root.clientWidth) root.classList.add('site-held');
    root.classList.add('site-locked');
    return () => root.classList.remove('site-locked', 'site-held');
  }, [sheet]);
}
