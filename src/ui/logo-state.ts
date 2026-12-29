'use client';

// What the browser knows of each team's logo for as long as the site stays open: it has it (drawn at
// once, wherever it stands next), or the file is missing (the team's letters at once). Without this a
// missing file is asked for again in every place, for browsers do not remember a "not found".

import { useSyncExternalStore } from 'react';
import { isResizable, teamLogoSource } from './image-copies';

export type LogoState = 'loaded' | 'missing';

const states = new Map<string, LogoState>();
const listeners = new Set<() => void>();
/** The loaded pictures, held so that the browser keeps them ready to draw. */
const held = new Map<string, HTMLImageElement>();

const tell = () => listeners.forEach((l) => l());

export function markLogo(src: string, state: LogoState): void {
  if (states.get(src) === state) return;
  states.set(src, state);
  tell();
}

/** Forgets the missing ones: a lost connection looks the same as a missing file. */
export function forgetMissing(): void {
  for (const [src, state] of states) if (state === 'missing') states.delete(src);
  tell();
}

function subscribe(listener: () => void): () => void {
  if (!listeners.size) window.addEventListener('online', forgetMissing);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('online', forgetMissing);
  };
}

/** Undefined while nothing is known, as in the server's page. */
export function useLogoState(src: string | null | undefined): LogoState | undefined {
  return useSyncExternalStore(subscribe, () => (src ? states.get(src) : undefined), () => undefined);
}

/** Loads one logo out of sight: the small copy every page shows, or the original where the copy is refused. */
function warm(src: string): Promise<void> {
  return new Promise((done) => {
    const img = new Image();
    let copy = teamLogoSource(src).srcSet;
    img.decoding = 'async';
    img.fetchPriority = 'low';
    img.onload = () => { held.set(src, img); markLogo(src, 'loaded'); done(); };
    img.onerror = () => {
      if (copy) { copy = undefined; img.removeAttribute('srcset'); img.src = src; return; }
      markLogo(src, 'missing');
      done();
    };
    if (copy) img.srcset = copy;
    else img.src = src;
  });
}

const AT_ONCE = 4;

/** Loads the logos not yet known, a few at a time. Only our own uploads: others have no small copy. */
export async function warmLogos(logos: readonly string[], stopped: () => boolean = () => false): Promise<void> {
  const left = [...new Set(logos)].filter((src) => !states.has(src) && isResizable(src));
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let src = left.shift(); src && !stopped(); src = left.shift()) if (!states.has(src)) await warm(src);
  }));
}
