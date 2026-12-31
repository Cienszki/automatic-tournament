'use client';

// "Mgła" for a choice made inside a page (another player, another category, the next ten rows): what the
// choice changes goes into the mist and comes out of it, as between pages; the choices themselves
// (`[data-keep]`) stand still. klasyka.css draws it.

import { flushSync } from 'react-dom';

interface Transition { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void>; skipTransition: () => void }
let running: Transition | null = null;

const name = (on: boolean) => document.querySelectorAll<HTMLElement>('.v9-main [data-keep]').forEach((el, i) => {
  if (on) { el.style.setProperty('view-transition-name', `v9-keep-${i}`); el.style.setProperty('view-transition-class', 'v9-keep'); } else { el.style.removeProperty('view-transition-name'); el.style.removeProperty('view-transition-class'); }
});

export function mist(update: () => void): void {
  const doc = document as Document & { startViewTransition?: (f: () => void) => Transition };
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { update(); return; }
  running?.skipTransition();
  const root = document.documentElement;
  root.dataset.v9Pick = '';
  name(true);
  const now = doc.startViewTransition(() => { flushSync(update); name(true); });
  running = now;
  now.ready.catch(() => {});
  now.updateCallbackDone.catch(() => {});
  now.finished.catch(() => {}).finally(() => { if (running !== now) return; running = null; name(false); delete root.dataset.v9Pick; });
}
