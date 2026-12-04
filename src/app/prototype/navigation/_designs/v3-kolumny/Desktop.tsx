'use client';

// Kolumny from a tablet up: the first column (or its rail) and the row of columns, measured to the
// window. Keys: arrows between columns and rows, Escape closes the last, digits open sections, "/"
// searches or filters.

import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef } from 'react';
import { useNav, useShortcuts } from '../../_shared/nav';
import { useBox } from '../../_shared/pieces/basics';
import { allocate, needOf, RAIL, ROOT } from './layout';
import { Column } from './Column';
import { Rail, Root } from './Root';
import { useSections } from './sections';
import { useColumns } from './state';
import { familyOf } from './trail';

const focusables = (el: Element | null) => (el ? Array.from(el.querySelectorAll<HTMLElement>('[data-body] a[href], [data-body] button:not([disabled]), nav a[href]')).filter((x) => x.offsetParent !== null) : []);

export function Desktop() {
  const t = useTranslations('v3');
  const nav = useNav();
  const c = useColumns();
  const sections = useSections();
  const [ref, box] = useBox<HTMLDivElement>();
  const search = useRef<HTMLInputElement>(null);
  const { places } = c.trail;
  const W = box.w;

  const plan = useMemo(() => {
    if (!W) return null;
    const needs = places.map(needOf);
    const last = places[places.length - 1];
    const prev = places[places.length - 2];
    const pair = !!prev && prev.kind === last.kind && (last.kind === 'team' || last.kind === 'player' || last.kind === 'match');
    const full = allocate(W - ROOT, needs, c.focus, pair);
    const shown = full.filter((s) => !s.spine).length;
    const rail = W < 1000 ? places[0].kind !== 'start' || places.length > 1 : shown < Math.min(places.length, 2) && W < 1700;
    return { rail, slots: rail ? allocate(W - RAIL, needs, c.focus, pair) : full };
  }, [W, places, c.focus]);

  // Which columns were there before this move: only new ones slide out.
  const seen = useRef<Set<string>>(new Set());
  const keys = places.map(familyOf);
  const fresh = new Set(keys.filter((k) => !seen.current.has(k)));
  const first = useRef(true);
  useEffect(() => { seen.current = new Set(keys); first.current = false; });

  // After a move the newest column's heading takes the focus.
  const area = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (nav.moves === 0) return;
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement) return;
      const col = area.current?.querySelector<HTMLElement>(`[data-col="${places.length - 1}"]`);
      col?.querySelector<HTMLElement>('[data-screen-title]')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [nav.moves, places.length]);

  const columnOf = (el: Element | null) => { const col = el?.closest<HTMLElement>('[data-col]'); return col ? Number(col.dataset.col) : el?.closest('.kol-root, .kol-rail') ? -1 : null; };
  const toColumn = (i: number) => {
    if (i < 0) { (area.current?.parentElement?.querySelector('.kol-root a[aria-current], .kol-rail a[aria-current], .kol-root a, .kol-rail a') as HTMLElement | null)?.focus(); return; }
    if (plan?.slots[i]?.spine) c.setFocus(i);
    requestAnimationFrame(() => {
      const col = area.current?.querySelector(`[data-col="${i}"]`);
      const target = col?.querySelector<HTMLElement>('[data-body] a[aria-current]') ?? col?.querySelector<HTMLElement>('[data-screen-title]') ?? focusables(col ?? null)[0];
      target?.focus();
      target?.scrollIntoView({ block: 'nearest' });
    });
  };
  const row = (dir: 1 | -1) => {
    const active = document.activeElement;
    const i = columnOf(active);
    const host = i === null ? area.current?.querySelector(`[data-col="${places.length - 1}"]`) : i < 0 ? area.current?.parentElement?.querySelector('.kol-root, .kol-rail') : area.current?.querySelector(`[data-col="${i}"]`);
    const list = focusables(host ?? null);
    const at = list.indexOf(active as HTMLElement);
    const next = list[at < 0 ? 0 : Math.max(0, Math.min(list.length - 1, at + dir))];
    next?.focus();
    next?.scrollIntoView({ block: 'nearest' });
  };

  useShortcuts([
    { keys: 'ArrowLeft', label: t('keys.left'), run: () => { const i = columnOf(document.activeElement); toColumn(i === null ? places.length - 1 : i - 1); } },
    { keys: 'ArrowRight', label: t('keys.right'), run: () => { const i = columnOf(document.activeElement); toColumn(i === null ? 0 : Math.min(places.length - 1, i + 1)); } },
    { keys: 'ArrowUp', label: t('keys.up'), run: () => row(-1) },
    { keys: 'ArrowDown', label: t('keys.down'), run: () => row(1) },
    { keys: 'Escape', label: t('keys.close'), run: () => { if (!(places.length === 1 && places[0].kind === 'start')) c.closeAt(places.length - 1); } },
    { keys: '/', label: t('keys.search'), run: () => {
      const i = columnOf(document.activeElement);
      const col = i !== null && i >= 0 ? area.current?.querySelector<HTMLElement>(`[data-col="${i}"] [aria-label="${t('filter')}"]`) : null;
      if (col) col.click(); else search.current?.focus();
    } },
    ...sections.slice(0, 9).map((s, n) => ({ keys: String(n + 1), label: s.title, run: () => c.openFrom(-1, s.place) })),
  ], [places.length, plan, sections]);

  const teamAt = (i: number) => places.slice(0, i).some((p) => p.kind === 'team' && places[i].kind === 'player' && p.id === (places[i] as { team: string }).team);

  return (
    <div ref={ref} className="kol fixed inset-0 flex">
      {plan && (
        <>
          <div className="kol-root-slot shrink-0 h-full relative z-[3]" style={{ width: plan.rail ? RAIL : ROOT }}>
            {plan.rail ? (
              <div className="kol-railbox h-full">
                <Rail />
                <div className="kol-flyout"><Root ref={search} /></div>
              </div>
            ) : <Root ref={search} />}
          </div>
          <div ref={area} className="kol-area relative flex-1 min-w-0 h-full">
            {places.map((p, i) => {
              const s = plan.slots[i];
              return <Column key={keys[i]} place={p} index={i} x={s.x} w={s.w} spine={s.spine} last={i === places.length - 1} teamOnLeft={teamAt(i)} flash={c.flash.index === i ? c.flash.n : 0} entering={!first.current && fresh.has(keys[i])} />;
            })}
          </div>
        </>
      )}
    </div>
  );
}
