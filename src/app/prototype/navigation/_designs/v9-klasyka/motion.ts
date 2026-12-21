'use client';

// Motion that only says where things went. A move runs inside a View Transition where the browser
// has one: the content leaves and arrives with a short fade and a slight shift in the direction of
// the move, a crest grows into the team's band, a match card rises into the sheet. Without View
// Transitions the new content fades in by itself (CSS, klasyka.css). Reduced motion: instant.

import { useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';
import type { Nav } from '../../_shared/nav';
import { depthOf, parsePath, pathOf, type Place } from '../../_shared/places';
import { siblingsOf } from '../../_shared/season/resolve';
import type { Season } from '../../_shared/season/season';
import { WORDS, wordOf } from './model';

export type Move = 'left' | 'right' | 'deeper' | 'up' | 'sheet' | 'swap' | 'panel' | 'crest' | 'none';

/** How a move looks, from the page you see to the place you go. */
export function moveOf(season: Season, from: Place, to: Place, clickedCrest: boolean): Move {
  if (pathOf(from) === pathOf(to)) return 'none';
  if (to.kind === 'match') return from.kind === 'match' ? 'swap' : 'sheet';
  if (to.kind === 'player' || (from.kind === 'player' && to.kind === 'team' && to.id === from.team)) return 'panel';
  // From one team to another Drużyny moves its own stripes (TeamStripes.tsx): no transition of the page.
  if ((from.kind === 'team' || from.kind === 'teams' || from.kind === 'player') && (to.kind === 'team' || to.kind === 'teams')) return 'none';
  if (to.kind === 'team' && clickedCrest) return 'crest';
  const a = WORDS.indexOf(wordOf(from) ?? ('' as never));
  const b = WORDS.indexOf(wordOf(to) ?? ('' as never));
  if (a >= 0 && b >= 0 && a !== b) return b > a ? 'right' : 'left';
  const da = depthOf(from);
  const db = depthOf(to);
  if (db !== da) return db > da ? 'deeper' : 'up';
  const list = siblingsOf(season, to).map(pathOf);
  const i = list.indexOf(pathOf(from));
  const j = list.indexOf(pathOf(to));
  if (i >= 0 && j >= 0) return j > i ? 'right' : 'left';
  return 'deeper';
}

// The link that was just clicked: it is what the content grows from.
let lastLink: HTMLAnchorElement | null = null;
let lastAt = 0;

export function useClickMemory(): void {
  useEffect(() => {
    const on = (e: MouseEvent) => { lastLink = (e.target as Element | null)?.closest?.('a') ?? null; lastAt = performance.now(); };
    document.addEventListener('click', on, true);
    return () => document.removeEventListener('click', on, true);
  }, []);
}

function clickedLink(to: Place): HTMLAnchorElement | null {
  if (!lastLink || performance.now() - lastAt > 600 || !lastLink.isConnected) return null;
  const path = (lastLink.getAttribute('href') ?? '').split('?')[0];
  return pathOf(parsePath(path)) === pathOf(to) ? lastLink : null;
}
export const clickedCrest = (to: Place): boolean => !!clickedLink(to)?.closest('[data-v9-crests]');

/** Whether the screen now being drawn arrived inside a View Transition (then its own CSS entrance is off). */
let inTransition = false;
export const arrivedInTransition = (): boolean => inTransition;

type StartViewTransition = (update: () => void) => { finished: Promise<void> };

/** `go` with motion: what the design hands to every link through NavScope. */
export function useMotionGo(nav: Nav, season: Season, from: Place, reduced: boolean, onMove: (move: Move) => void): Nav['go'] {
  return useCallback((to, options) => {
    const move = moveOf(season, from, to, clickedCrest(to));
    onMove(move);
    const start = (document as Document & { startViewTransition?: StartViewTransition }).startViewTransition?.bind(document);
    if (reduced || !start || move === 'none') { nav.go(to, options); return; }
    const el = move === 'sheet' || move === 'crest' ? clickedLink(to) : null;
    const name = move === 'sheet' ? 'v9-sheet' : 'v9-crest';
    if (el) el.style.setProperty('view-transition-name', name);
    const root = document.documentElement;
    try {
      const vt = start(() => {
        if (el) el.style.removeProperty('view-transition-name');
        root.dataset.v9Move = move;
        inTransition = true;
        try { flushSync(() => nav.go(to, options)); } finally { inTransition = false; }
      });
      vt.finished.finally(() => { if (root.dataset.v9Move === move) delete root.dataset.v9Move; });
    } catch {
      if (el) el.style.removeProperty('view-transition-name');
      nav.go(to, options);
    }
  }, [nav, season, from, reduced, onMove]);
}
