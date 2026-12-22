// "Mgła" (NAVIGATION.md section 8): a move between pages of the frame is a cross-fade through a blur,
// with its smaller version for a tab of the same place, as a View Transition around Next's client
// navigation. The rail, the phone's bars and the folder tabs are groups of their own that never
// animate (site.css). Reduced motion, or a browser without View Transitions: the page is swapped at
// once. A move never waits for data before it starts: when the new page is not on screen within
// 150 ms (it was not prefetched), the transition is skipped, the old page stays usable and the frame
// shows its 2 px line until the new page arrives.

import { wordOf } from '../domain/navigation';
import type { Place } from '../domain/places';

/** Another place of the rail, or a tab (a deeper page) of the same place. */
export type MoveScope = 'page' | 'tab';

export const moveScope = (from: Place, to: Place): MoveScope => {
  const a = wordOf(from);
  return a !== null && a === wordOf(to) ? 'tab' : 'page';
};

/** How long a transition waits for the new page before it gives up its animation. */
export const WAIT_MS = 150;
/** The browser gives up on its own after 4 s; the frame lets the transition go well before. */
const GIVE_UP_MS = 3000;

interface Transition { skipTransition: () => void; finished: Promise<void>; ready: Promise<void>; updateCallbackDone: Promise<void> }
type StartViewTransition = (update: () => Promise<void>) => Transition;

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * Runs `update` (which starts the navigation and resolves when the new page is shown) inside a View
 * Transition of `scope`, or plainly where there is none.
 */
export function startMove(scope: MoveScope, update: () => Promise<void>): void {
  const doc = document as Document & { startViewTransition?: StartViewTransition };
  if (!doc.startViewTransition || prefersReducedMotion()) { void update(); return; }
  const root = document.documentElement;
  root.dataset.siteMove = scope;
  // While a transition runs the page is not hit-tested, so the hovered row of the rail would lose its
  // hover and its word would flicker: the row is held as it is until the move is over.
  const held = document.querySelector<HTMLElement>('.site-rail [data-rail-row]:hover');
  held?.setAttribute('data-held', '');
  let done = false;
  const transition = doc.startViewTransition.call(document, () => {
    const shown = update().finally(() => { done = true; });
    const giveUp = new Promise<void>((resolve) => window.setTimeout(resolve, GIVE_UP_MS));
    return Promise.race([shown, giveUp]);
  });
  // Not shown within the wait: no animation, and the page under it is drawn again at once.
  window.setTimeout(() => { if (!done) transition.skipTransition(); }, WAIT_MS);
  // A skipped transition rejects these; that is expected, not an error.
  transition.ready.catch(() => {});
  transition.updateCallbackDone.catch(() => {});
  transition.finished.catch(() => {}).finally(() => {
    held?.removeAttribute('data-held');
    if (root.dataset.siteMove === scope) delete root.dataset.siteMove;
  });
}
