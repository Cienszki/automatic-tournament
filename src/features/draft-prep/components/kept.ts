'use client';

// What a captain changes stays in this browser, under the live tool's own keys, so that nothing already
// prepared is lost: the line-ups, the corrections of the sheet, and one draft for each pair of teams.

import { useCallback, useEffect, useState } from 'react';
import type { Slot } from '../domain/lineup';

function read<T>(key: string, empty: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T | null) ?? empty; } catch { return empty; }
}
function write(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* A private window keeps nothing. */ }
}

/** A value of the browser's storage: `empty` in the page's HTML, the stored one before the first paint after it. */
function useKept<T extends object>(key: string, empty: T): [T, (change: (now: T) => T) => void] {
  const [value, setValue] = useState<T>(empty);
  useEffect(() => { setValue(read(key, empty)); /* `empty` is the same object every time. */ }, [key, empty]);
  const change = useCallback((next: (now: T) => T) => setValue((now) => { const made = next(now); write(key, made); return made; }), [key]);
  return [value, change];
}

const NOTHING = {};

interface Saved { overrides?: Record<string, Record<number, Slot>> }
/** The captain's own players in the places of a team's five; `set(…, null)` brings the roster's back. */
export function useLineupChanges(tournamentId: string) {
  const [saved, change] = useKept<Saved>(`draft-prep:${tournamentId}`, NOTHING);
  const set = (teamId: string, place: number, slot: Slot | null) => change((now) => {
    const own = { ...now.overrides?.[teamId] };
    if (slot) own[place] = slot; else delete own[place];
    return { ...now, overrides: { ...now.overrides, [teamId]: own } };
  });
  return { of: (teamId: string) => saved.overrides?.[teamId], set };
}

/** The captain's corrections of one team: the order of picks (by player), and heroes somebody will or will not play. */
export interface TeamEdits { order?: string[]; out?: Record<string, number[]>; add?: Record<string, number[]> }
export function useCorrections(tournamentId: string) {
  const [all, change] = useKept<Record<string, TeamEdits>>(`draft-prep:${tournamentId}:edits`, NOTHING);
  const put = (teamId: string, next: (now: TeamEdits) => TeamEdits) => change((now) => ({ ...now, [teamId]: next(now[teamId] ?? {}) }));
  const move = (from: 'out' | 'add', to: 'out' | 'add') => (teamId: string, player: string, hero: number) => put(teamId, (e) => ({
    ...e,
    [to]: { ...e[to], [player]: [...new Set([...(e[to]?.[player] ?? []), hero])] },
    [from]: { ...e[from], [player]: (e[from]?.[player] ?? []).filter((h) => h !== hero) },
  }));
  return {
    all, setOrder: (teamId: string, order: string[]) => put(teamId, (e) => ({ ...e, order })),
    takeOut: move('add', 'out'), putIn: move('out', 'add'), clear: (teamId: string) => put(teamId, () => ({})),
  };
}

const STEPS = 24;
interface SavedDraft { steps: (number | null)[]; usFirst: boolean; assign: Record<number, string> }
const EMPTY: SavedDraft = { steps: Array<number | null>(STEPS).fill(null), usFirst: true, assign: {} };

/** The draft being played for this pair of teams, seen from ours. */
export function useDraft(tournamentId: string, pair: string) {
  const key = `draft-prep:${tournamentId}:drafts`;
  const [draft, setDraft] = useState<SavedDraft>(EMPTY);
  useEffect(() => {
    const kept = read<Record<string, SavedDraft>>(key, {})[pair];
    setDraft(kept ? { ...EMPTY, ...kept, steps: kept.steps?.length === STEPS ? kept.steps : EMPTY.steps } : EMPTY);
  }, [key, pair]);
  const change = useCallback((next: (now: SavedDraft) => SavedDraft) => setDraft((now) => {
    const made = next(now);
    if (made !== now) write(key, { ...read<Record<string, SavedDraft>>(key, {}), [pair]: made });
    return made;
  }), [key, pair]);
  const clearFrom = (from: number) => change((d) => ({ ...d, steps: d.steps.map((h, i) => (i >= from ? null : h)) }));
  return {
    ...draft,
    setUsFirst: (usFirst: boolean) => change((d) => ({ ...d, usFirst })),
    /** Plays a hero at the next step; `owner`: the player it goes to, as the advice said. */
    push: (hero: number, owner?: string) => change((d) => {
      const next = d.steps.indexOf(null);
      if (next < 0 || d.steps.includes(hero)) return d;
      return { ...d, steps: d.steps.map((h, i) => (i === next ? hero : h)), assign: owner ? { ...d.assign, [hero]: owner } : d.assign };
    }),
    undo: () => change((d) => { const last = d.steps.findLastIndex((h) => h !== null); return last < 0 ? d : { ...d, steps: d.steps.map((h, i) => (i === last ? null : h)) }; }),
    /** Back to a step: it and everything after it is taken off. */
    clearFrom,
    reset: () => change((d) => ({ ...d, steps: EMPTY.steps, assign: {} })),
    setOwner: (hero: number, player: string) => change((d) => ({ ...d, assign: { ...d.assign, [hero]: player } })),
  };
}
export type Draft = ReturnType<typeof useDraft>;
