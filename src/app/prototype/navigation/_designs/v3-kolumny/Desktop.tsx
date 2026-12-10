'use client';

// Kolumny from a tablet up: the first column (or its rail) and the row of columns, measured to the
// window. Keys: arrows between columns and rows, Escape closes the last, digits open sections, "/"
// searches or filters.

import { useTranslations } from 'next-intl';
import React, { useEffect, useMemo, useRef } from 'react';
import { Swords } from 'lucide-react';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useNav, useShortcuts } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { t as shared } from '../../_shared/text';
import { useBox } from '../../_shared/pieces/basics';
import { allocate, needOf, RAIL, ROOT } from './layout';
import { Column } from './Column';
import { Rail, Root } from './Root';
import { useSections } from './sections';
import { useColumns } from './state';
import { familyOf } from './trail';

const focusables = (el: Element | null) => (el ? Array.from(el.querySelectorAll<HTMLElement>('[data-body] a[href], [data-body] button:not([disabled]), nav a[href]')).filter((x) => x.offsetParent !== null) : []);

/** Two teams side by side: on the hairline between them, their record against each other, leading to the preparation. */
function Seam({ places, x, show }: { places: Place[]; x: number; show: boolean }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const [a, b] = places.slice(-2);
  if (!show || a.kind !== 'team' || b.kind !== 'team') return null;
  const ta = season.team(a.id);
  const tb = season.team(b.id);
  if (!ta || !tb) return null;
  const met = season.h2h(ta.id, tb.id).filter((m) => m.status === 'done');
  const wa = met.filter((m) => m.winnerId === ta.id).length;
  const wb = met.filter((m) => m.winnerId === tb.id).length;
  const label = met.length ? `${ta.name} ${wa}:${wb} ${tb.name}` : `${ta.name} ${t('vs')} ${tb.name}`;
  return (
    <div className="absolute z-[2] top-[60px] w-0 flex justify-center" style={{ left: x }}>
      <PlaceLink key={`${ta.id}-${tb.id}`} to={{ kind: 'prep', pair: [ta.slug, tb.slug] }} className="kol-seam nav-in shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-full text-[13px] font-bold tabular-nums whitespace-nowrap" aria-label={`${shared('places.prep')}: ${label}`} title={shared('places.prep')}>
        <Swords className="w-3.5 h-3.5" aria-hidden />{met.length ? `${wa}:${wb}` : t('vs')}
      </PlaceLink>
    </div>
  );
}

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
    let timer = 0;
    // The body of a new column arrives a frame later (Later in Column.tsx): look again once.
    const focus = (again: boolean) => {
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && active.closest('[data-col]')) return;
      const col = area.current?.querySelector<HTMLElement>(`[data-col="${places.length - 1}"]`);
      const title = col?.querySelector<HTMLElement>('[data-screen-title]');
      if (title) title.focus({ preventScroll: true });
      else if (again) timer = window.setTimeout(() => focus(false), 120);
    };
    const frame = requestAnimationFrame(() => focus(true));
    return () => { cancelAnimationFrame(frame); window.clearTimeout(timer); };
  }, [nav.moves, places.length]);

  const columnOf = (el: Element | null) => { const col = el?.closest<HTMLElement>('[data-col]'); return col ? Number(col.dataset.col) : el?.closest('.kol-root, .kol-rail') ? -1 : null; };
  const toColumn = (i: number) => {
    if (i < 0) { const root = area.current?.parentElement; (root?.querySelector<HTMLElement>('.kol-root .kol-section[aria-current], .kol-rail .kol-section[aria-current]') ?? root?.querySelector<HTMLElement>('.kol-root .kol-section, .kol-rail .kol-section'))?.focus(); return; }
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
            {plan.slots.length > 1 && <Seam places={places} x={plan.slots[places.length - 1].x} show={!plan.slots[places.length - 2].spine} />}
          </div>
        </>
      )}
    </div>
  );
}
