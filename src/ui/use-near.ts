'use client';

// Whether something further down a page is about to come into view, so that what it draws with is fetched
// then and not with the page. Once near, it stays so.

import { useEffect, useRef, useState, type RefObject } from 'react';

export function useNear<T extends HTMLElement>(ahead = '800px'): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    const watcher = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) setNear(true); }, { rootMargin: `${ahead} 0px` });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [near, ahead]);
  return [ref, near];
}
