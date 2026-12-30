'use client';

// What is open over the page on a phone (the sheet of places, the account, search) and the phone's
// Back: each has an entry of its own in the history, at the page's address, so Back closes what is
// open first and only then leaves the page (NAVIGATION.md section 7). The match window needs none of
// this: it has an address. Closed in any other way, its entry is taken away again; a move to another
// page takes the entry's place, so nothing is left in the history that Back would stop at for nothing.

import { useEffect, useRef } from 'react';

/** The phone's navigation: narrow windows, and touch screens of any width, where nothing can be hovered (site.css has the same). */
export const PHONE = '(max-width: 1023px), (hover: none)';
const KEY = 'siteLayer';

/** `moved`: a move closes it, so it goes at once; else it may go in its own way. */
type Close = (moved: boolean) => void;
/** `entered`: its entry is in the history. */
interface Layer { id: string; url: string; close: Close; entered: boolean }

/** What is open, the newest last. */
const open: Layer[] = [];
let count = 0;
/** Entries of layers that are closed, still to be taken out of the history. */
let leaving = 0;
/** What waits for a step back that this module asked for itself. */
let own: (() => void) | null = null;

const topId = (): string | undefined => (window.history.state as Record<string, string> | null)?.[KEY];

function back(by: number, then: () => void) {
  own = then;
  window.history.go(-by);
}

/** Runs `then` at once, or after our own step back that is under way: that step counts from where the history is when the browser gets to it. */
function whenStill(then: () => void) {
  if (!own) { then(); return; }
  const before = own;
  own = () => { before(); whenStill(then); };
}

function onPopState() {
  if (own) {
    // After Next has heard of the step as well: it would drop a move that is already on its way.
    window.setTimeout(() => { const then = own; own = null; then?.(); }, 0);
    return;
  }
  const at = topId();
  const i = at ? open.findIndex((l) => l.id === at) : -1;
  for (const layer of open.splice(i + 1).reverse()) layer.close(false);
  // An entry whose layer is long closed (Forward leads to it, or a reload) shows nothing: go on back.
  if (at && i < 0) window.history.back();
}

function enter(close: Close): Layer {
  const layer: Layer = { id: `${Math.round(performance.timeOrigin)}-${(count += 1)}`, url: window.location.href, close, entered: false };
  open.push(layer);
  whenStill(() => {
    // Closed before the history had come to rest: it never had an entry.
    if (!open.includes(layer)) return;
    layer.entered = true;
    // Next keeps its page in the entry's state; with it Next leaves the entry alone.
    const state = { ...(window.history.state as object | null), [KEY]: layer.id };
    if (leaving > 0) { leaving -= 1; window.history.replaceState(state, ''); } else window.history.pushState(state, '');
  });
  return layer;
}

/** Closed by the visitor: its entry goes. Nothing to do when Back or a move took it already. */
function leave(layer: Layer) {
  const i = open.indexOf(layer);
  if (i < 0) return;
  open.splice(i, 1);
  if (!layer.entered || window.location.href !== layer.url) return;
  leaving += 1;
  // Several closed at once go in one step.
  queueMicrotask(() => whenStill(() => {
    if (leaving === 0) return;
    const by = leaving;
    leaving = 0;
    back(by, () => {});
  }));
}

/** Closes everything that is open, then runs `move`, told whether its page takes the place of an entry of theirs. */
export function moveFromLayers(move: (replace: boolean) => void): void {
  // Something was closed this very moment: the move waits for the history to be back at the page.
  whenStill(() => {
    const closed = open.splice(0).reverse();
    for (const layer of closed) layer.close(true);
    // With them the entries of what was closed in this same step, which are still in the history.
    const entries = closed.length + leaving;
    leaving = 0;
    if (entries <= 1) move(entries === 1);
    else back(entries - 1, () => move(true));
  });
}

/** Closes everything that is open and stays on the page; false when nothing was. */
export function closeLayers(): boolean {
  const closed = open.slice().reverse();
  for (const layer of closed) { leave(layer); layer.close(true); }
  return closed.length > 0;
}

/** Listens to Back for as long as the frame is on the page. */
export function useBackCloses(): void {
  useEffect(() => {
    window.addEventListener('popstate', onPopState);
    // A reload keeps the entry of something that was open; it is closed now.
    const timer = window.setTimeout(() => { if (topId() && open.length === 0) window.history.back(); }, 0);
    // Nobody hears of a step back from here on.
    return () => { window.removeEventListener('popstate', onPopState); window.clearTimeout(timer); own = null; };
  }, []);
}

/** `on`: it is open. On a computer nothing is written to the history: Back is a page's there. */
export function useLayer(on: boolean, close: Close): void {
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!on || !window.matchMedia(PHONE).matches) return;
    const layer = enter((moved) => latest.current(moved));
    return () => leave(layer);
  }, [on]);
}
