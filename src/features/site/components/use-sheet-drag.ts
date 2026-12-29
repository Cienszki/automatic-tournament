'use client';

// On a phone a sheet follows a finger that pulls it down, and closes when it was pulled far enough or
// thrown; else it springs back. The finger holds it by its head, or anywhere in it while what is under
// the finger is scrolled to its top; otherwise that scrolls. Used by the sheets of the phone's
// navigation and by the match window. The style sheet moves the sheet by `--pulled`.

import { useEffect, useRef, type RefObject } from 'react';
import { PHONE } from './layers';

/** How far a finger moves before the sheet follows it (px); less stays a tap. */
const SLOP = 6;
const FAR_ENOUGH = 90;
/** A throw: this far (px), this fast (px a millisecond). */
const THROWN = { far: 30, fast: 0.6 };

/** Whether everything that scrolls between `el` and the sheet stands at its top. */
function atTop(el: Element | null, sheet: Element): boolean {
  for (let x = el; x && x !== sheet; x = x.parentElement) if (x.scrollTop > 0) return false;
  return true;
}

/** What is a sheet or a window of its own: a touch in one that lies over this one, wherever in the page it is drawn, is not this one's. */
const DIALOG = 'dialog, [role="dialog"]';

interface Pull { x: number; y: number; at: number; by: number; on: boolean }

/** `head`: the part of the sheet that always pulls it (a selector). */
export function useSheetDrag(sheet: RefObject<HTMLElement | null>, head: string, close: () => void): void {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let pull: Pull | null = null;
    const start = (e: TouchEvent) => {
      const target = e.target as Element;
      const mine = target.closest(DIALOG) === el.closest(DIALOG);
      const may = mine && e.touches.length === 1 && window.matchMedia(PHONE).matches && (el.contains(target.closest(head)) || atTop(target, el));
      if (may) pull = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: performance.now(), by: 0, on: false };
      else end();
    };
    const move = (e: TouchEvent) => {
      if (!pull) return;
      const by = e.touches[0].clientY - pull.y;
      const aside = Math.abs(e.touches[0].clientX - pull.x);
      if (!pull.on) {
        // iOS lets a gesture be taken only from its first move on.
        if (Math.max(Math.abs(by), aside) < SLOP) { if (by > aside && e.cancelable) e.preventDefault(); return; }
        // Up, or sideways: the content's own.
        if (by <= 0 || aside > by) { pull = null; return; }
        pull.on = true;
        el.setAttribute('data-dragged', '');
      }
      pull.by = Math.max(0, by);
      el.style.setProperty('--pulled', `${pull.by}px`);
      if (e.cancelable) e.preventDefault();
    };
    const end = () => {
      const was = pull;
      pull = null;
      if (!was?.on) return;
      el.removeAttribute('data-dragged');
      const thrown = was.by > THROWN.far && was.by / Math.max(1, performance.now() - was.at) > THROWN.fast;
      // Closing goes on from where the finger left it.
      if (was.by > FAR_ENOUGH || thrown) latest.current();
      else el.style.removeProperty('--pulled');
    };
    // Not passive: the sheet takes the gesture from the page only once it follows the finger.
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [sheet, head]);
}
