'use client';

// "Mgła" for a choice made inside a page (another player, another statistic, the next rows): what the
// choice changes goes into the mist and comes out of it, as between pages; the choices themselves
// (`data-keep`) stand still. stats.css draws it, over the frame's own groups (site.css).

import { flushSync } from 'react-dom';

interface Transition { finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void>; skipTransition: () => void }
let running: Transition | null = null;

function nameKept(on: boolean): void {
  document.querySelectorAll<HTMLElement>('.stat [data-keep]').forEach((el, i) => {
    if (on) { el.style.setProperty('view-transition-name', `stat-keep-${i}`); el.style.setProperty('view-transition-class', 'stat-keep'); return; }
    el.style.removeProperty('view-transition-name');
    el.style.removeProperty('view-transition-class');
  });
}

export function mist(update: () => void): void {
  const doc = document as Document & { startViewTransition?: (f: () => void) => Transition };
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { update(); return; }
  running?.skipTransition();
  const root = document.documentElement;
  root.dataset.stPick = '';
  nameKept(true);
  const now = doc.startViewTransition(() => { flushSync(update); nameKept(true); });
  running = now;
  now.ready.catch(() => {});
  now.updateCallbackDone.catch(() => {});
  now.finished.catch(() => {}).finally(() => {
    if (running !== now) return;
    running = null;
    nameKept(false);
    delete root.dataset.stPick;
  });
}
