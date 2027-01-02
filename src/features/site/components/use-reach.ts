'use client';

// A page of the frame is fetched when the visitor reaches for its link: with the pointer, a finger or the
// keyboard (WP-11). Fetched for every link in sight, as Next does by itself, each page view brought up to
// 285 kB of pages that were mostly never opened. A page comes from the CDN, so the time between reaching
// and clicking is enough for it.

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { samePlace, type Place } from '../domain/places';
import { isBuilt } from '../domain/redirects';
import { useFrame } from './frame-context';

/** Fetches a place's page ahead of a move; a page of the old site is never fetched. */
export function useFetchAhead(): (place: Place) => void {
  const { href } = useFrame();
  const router = useRouter();
  return useCallback((place) => { if (isBuilt(place)) router.prefetch(href(place)); }, [href, router]);
}

/** What a link to a place of the frame takes besides its address. A finger is a pointer too: it enters as it touches. */
export function useReach(): (place: Place) => { prefetch: false; onPointerEnter?: () => void; onFocus?: () => void } {
  const { here } = useFrame();
  const ahead = useFetchAhead();
  return (place) => {
    if (samePlace(place, here)) return { prefetch: false };
    const ask = () => ahead(place);
    return { prefetch: false, onPointerEnter: ask, onFocus: ask };
  };
}
