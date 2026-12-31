'use client';

// Motion that only says where things went. A move runs inside a View Transition where the browser
// has one; the rail is a group of its own that never animates, so it never moves.
//   - Another page (another place of the rail, `scope` page): the transition the picker's
//     "Przejście" chooses (`fx`, html[data-v9-fx]); klasyka.css draws all five, each 250 to 450 ms.
//   - A tab of the same page (`scope` sub): a smaller version of the same transition.
//   - A crest grows into the team's band, a match card rises into the sheet, as before.
// Without View Transitions the new content enters by itself (CSS, klasyka.css). Reduced motion: instant.

import { useCallback, useEffect } from 'react';
import { flushSync } from 'react-dom';
import type { Nav } from '../../_shared/nav';
import { depthOf, parsePath, pathOf, type Place } from '../../_shared/places';
import { siblingsOf } from '../../_shared/season/resolve';
import type { Season } from '../../_shared/season/season';
import { WORDS, wordOf } from './model';

export type Move = 'left' | 'right' | 'deeper' | 'up' | 'sheet' | 'swap' | 'panel' | 'crest' | 'none';
/** Another place of the rail, another tab (or deeper) of the same place, or a move with its own motion (a sheet, a panel, a crest). */
export type Scope = 'page' | 'sub' | 'none';
/** Where the new content comes from: down the rail (or into the page), up it, or a tab to the left or right. */
export type Dir = 'down' | 'up' | 'left' | 'right';
export interface MoveInfo { move: Move; scope: Scope; dir: Dir }

/** The scope and direction of a move, from the page you see to the place you go. */
export function moveInfo(season: Season, from: Place, to: Place, clickedCrest: boolean): MoveInfo {
  const move = moveOf(season, from, to, clickedCrest);
  const a = WORDS.indexOf(wordOf(from) ?? ('' as never));
  const b = WORDS.indexOf(wordOf(to) ?? ('' as never));
  if (move === 'none' || move === 'sheet' || move === 'swap' || move === 'panel' || move === 'crest') return { move, scope: 'none', dir: 'down' };
  if (a !== b || a < 0) return { move, scope: 'page', dir: a >= 0 && b >= 0 && b < a ? 'up' : 'down' };
  return { move, scope: 'sub', dir: move === 'left' ? 'left' : move === 'right' ? 'right' : move === 'up' ? 'up' : 'down' };
}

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
export function useMotionGo(nav: Nav, season: Season, from: Place, reduced: boolean, onMove: (info: MoveInfo) => void): Nav['go'] {
  return useCallback((to, options) => {
    const info = moveInfo(season, from, to, clickedCrest(to));
    const { move } = info;
    onMove(info);
    const start = (document as Document & { startViewTransition?: StartViewTransition }).startViewTransition?.bind(document);
    // A player's panel and a match's sheet come out of the mist by themselves (teams.css, klasyka.css): a
    // transition would draw the old and the new one over each other.
    if (reduced || !start || move === 'none' || move === 'panel' || move === 'sheet' || move === 'swap') { nav.go(to, options); return; }
    const el = move === 'crest' ? clickedLink(to) : null;
    const name = 'v9-crest';
    if (el) el.style.setProperty('view-transition-name', name);
    const root = document.documentElement;
    try {
      const vt = start(() => {
        if (el) el.style.removeProperty('view-transition-name');
        root.dataset.v9Move = move;
        root.dataset.v9Scope = info.scope;
        root.dataset.v9Dir = info.dir;
        inTransition = true;
        try { flushSync(() => nav.go(to, options)); } finally { inTransition = false; }
      });
      vt.finished.finally(() => {
        if (root.dataset.v9Move !== move) return;
        delete root.dataset.v9Move; delete root.dataset.v9Scope; delete root.dataset.v9Dir;
      });
    } catch {
      if (el) el.style.removeProperty('view-transition-name');
      nav.go(to, options);
    }
  }, [nav, season, from, reduced, onMove]);
}

/**
 * "Kaskada": the new page's parts rise one after another, its title first. The parts are the
 * shown children of the first element (from `main` down) that has more than one; the first five get
 * a growing delay. Runs on the live page, so it shows inside a View Transition too.
 */
export function cascade(main: HTMLElement | null): void {
  const shown = (el: Element) => [...el.children].filter((x): x is HTMLElement => x instanceof HTMLElement && x.offsetHeight > 2);
  let el: HTMLElement | null = main;
  let parts = el ? shown(el) : [];
  for (let depth = 0; parts.length === 1 && depth < 24; depth++) { el = parts[0]; parts = shown(el); }
  // A page drawn as one block (or not drawn yet) rises as one.
  if (parts.length < 2 && main?.firstElementChild instanceof HTMLElement) parts = [main.firstElementChild];
  parts.forEach((x, i) => {
    x.style.setProperty('--v9-i', String(Math.min(i, 4)));
    x.classList.add('v9-cascade-part');
    x.addEventListener('animationend', () => x.classList.remove('v9-cascade-part'), { once: true });
  });
}
