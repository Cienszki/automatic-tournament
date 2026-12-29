'use client';

// The match window's small pictures: a player's face from Steam and a hero's portrait. One that does
// not load leaves the player's initial, or an empty tile, of the same size: nothing jumps. The style
// sheet gives each its size.

import { useCallback, useState } from 'react';

function usePicture(src: string | null | undefined) {
  const [failed, setFailed] = useState<string | null>(null);
  const onError = useCallback(() => setFailed(src ?? null), [src]);
  // An error from before the page's script ran fired no handler; a broken picture that is done has no size.
  const check = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth === 0 && el.loading !== 'lazy') onError(); }, [onError]);
  return { shown: src && failed !== src ? src : null, onError, check };
}

export function Face({ name, src, className = '' }: { name: string; src: string | null; className?: string }) {
  const { shown, onError, check } = usePicture(src);
  if (!shown) return <span aria-hidden className={`mx-face mx-face-none ${className}`}>{[...name.trim()][0]?.toUpperCase() ?? '?'}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={check} src={shown} alt="" loading="lazy" decoding="async" onError={onError} className={`mx-face ${className}`} />;
}

/** `src` null: the game's record names no hero. The hero's name is said beside it, or in `alt`. */
export function Hero({ src, alt = '', className = '' }: { src: string | null; alt?: string; className?: string }) {
  const { shown, onError, check } = usePicture(src);
  if (!shown) return <span aria-hidden className={`mx-hero mx-hero-none ${className}`} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={check} src={shown} alt={alt} loading="lazy" decoding="async" onError={onError} className={`mx-hero ${className}`} />;
}
