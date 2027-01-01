'use client';

// The things of the tier list, the visitor's own order of them kept in their browser, and dragging one
// from tier to tier.

import { useCallback, useEffect, useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { tiered, TIERS, type Tier, type TiersView } from '../../../domain/views/tiers';
import type { StatsPerson } from '../../../domain/views/directory';
import { useNumbers, useStats, useWords } from '../../stats-context';
import { percent } from '../../kit/parts';

export type Kind = 'heroes' | 'players';
export interface Item { id: string; name: string; /** By the season's numbers. */ tier: Tier; hero: number; person?: StatsPerson; note: string }

export function useItems(view: TiersView, kind: Kind, role: string): Item[] {
  const t = useWords();
  const { decimals } = useNumbers();
  const { person, clubOf, hero } = useStats();
  return useMemo(() => {
    if (kind === 'heroes') {
      const tiers = tiered(view.heroes.map((h) => h.score));
      return view.heroes.map((h, i) => ({ id: String(h.id), name: hero(h.id), tier: tiers[i], hero: h.id, note: h.picks ? t('tiers.hero', { picks: h.picks, bans: h.bans, wins: percent(h.wins / h.picks) }) : t('tiers.unplayed', { bans: h.bans }) }));
    }
    const list = view.players.flatMap((p) => { const who = person(p.id); return who && (!role || who.role === role) ? [{ ...p, who }] : []; });
    const tiers = tiered(list.map((p) => p.score));
    return list.map((p, i) => ({ id: p.id, name: p.who.name, tier: tiers[i], hero: p.who.hero, person: p.who, note: t('tiers.player', { score: decimals(p.score, 2), team: clubOf(p.id)?.name ?? '' }) }));
  }, [view, kind, role, t, decimals, person, clubOf, hero]);
}

type Moved = Record<string, Tier>;

/** What the visitor moved, by id, kept in their browser for each kind and position. */
export function useOwnList(season: string, kind: Kind, role: string): [Moved, (next: Moved) => void] {
  const key = `statslab-tiers-${season}-${kind}-${role || 'all'}`;
  const [moved, setMoved] = useState<Moved>({});
  useEffect(() => {
    try { setMoved(JSON.parse(localStorage.getItem(key) ?? '{}') as Moved); } catch { setMoved({}); }
  }, [key]);
  const keep = useCallback((next: Moved) => {
    setMoved(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* a browser without storage keeps it until the page closes */ }
  }, [key]);
  return [moved, keep];
}

export interface Drag { id: string; x: number; y: number; over: Tier | null }
const under = (e: PointerEvent) => (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-tier]')?.getAttribute('data-tier') as Tier | null | undefined) ?? null;

/** Dragging: the thing follows the pointer and falls on the tier under it; on a keyboard its letter moves it. */
export function useDrag(on: boolean, items: readonly Item[], moved: Moved, keep: (next: Moved) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const put = useCallback((id: string, tier: Tier) => {
    const next = { ...moved, [id]: tier };
    if (items.find((x) => x.id === id)?.tier === tier) delete next[id];
    keep(next);
  }, [items, moved, keep]);
  const id = drag?.id;
  useEffect(() => {
    if (!id) return;
    const move = (e: PointerEvent) => setDrag((d) => d && { ...d, x: e.clientX, y: e.clientY, over: under(e) });
    const drop = (e: PointerEvent) => { const tier = under(e); if (tier) put(id, tier); setDrag(null); };
    const stop = () => setDrag(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', stop);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', stop); };
  }, [id, put]);
  const grip = (item: Item): { style?: CSSProperties; className: string; tabIndex?: number; onPointerDown?: (e: ReactPointerEvent) => void; onKeyDown?: (e: KeyboardEvent) => void } => (on ? {
    className: 'tier-grip', style: { opacity: id === item.id ? 0.25 : 1 }, tabIndex: 0,
    onPointerDown: (e) => { e.preventDefault(); setDrag({ id: item.id, x: e.clientX, y: e.clientY, over: moved[item.id] ?? item.tier }); },
    onKeyDown: (e) => { const tier = TIERS.find((x) => x === e.key.toUpperCase()); if (tier && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); put(item.id, tier); } },
  } : { className: 'block' });
  return { drag, grip };
}
