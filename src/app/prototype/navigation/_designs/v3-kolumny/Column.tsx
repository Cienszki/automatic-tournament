'use client';

// One column: its ruler (name, neighbours, filter, pin, close) and its body; or, folded, a spine
// with a vertical name. Opening slides it out from under the column on its left; a new width or
// place glides there.

import { ChevronLeft, ChevronRight, Pin, PinOff, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { startTransition, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink, useReducedMotion } from '../../_shared/nav';
import type { Place } from '../../_shared/places';
import { LiveDot, PlayerAvatar, TeamCrest } from '../../_shared/pieces/basics';
import { PlaceScreen } from '../../_shared/screens/PlaceScreen';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { StatsScreen } from '../../_shared/screens/StatsScreens';
import { PlayerScreen, TeamScreen, TeamsScreen } from '../../_shared/screens/TeamScreens';
import { neighbours, titleOf } from '../../_shared/season/resolve';
import { tablesName } from '../../_shared/season/search';
import { t as shared } from '../../_shared/text';
import { StatsList, TeamsList } from './lists';
import { ColumnScope, useColumns } from './state';
import { Today } from './Today';

/** The name a column's ruler and spine carry. */
export function columnName(season: ReturnType<typeof useSeason>, p: Place): string {
  switch (p.kind) {
    case 'start': return shared('common.today');
    case 'schedule': return p.unit ? `${shared('places.schedule')} · ${titleOf(season, p)}` : shared('places.schedule');
    case 'tables': return season.has.lan ? shared('places.table') : tablesName(season);
    default: return titleOf(season, p);
  }
}

const ENTITY = new Set<Place['kind']>(['team', 'player', 'match']);
const FILTERED = new Set<Place['kind']>(['teams', 'stats']);

export function Body({ place, width, filter, teamOnLeft, after }: { place: Place; width: number; filter: string; teamOnLeft: boolean; after?: React.ReactNode }) {
  const compact = width < 560 ? 'compact' : 'normal';
  switch (place.kind) {
    case 'start': return <Today after={after} />;
    case 'teams': return width < 560 ? <div className="h-full overflow-y-auto overflow-x-hidden nav-scroll"><TeamsList filter={filter} /></div> : <TeamsScreen title={false} />;
    case 'stats': return width < 720 ? <div className="h-full overflow-y-auto overflow-x-hidden nav-scroll"><StatsList filter={filter} /></div> : <StatsScreen title={false} />;
    case 'schedule': return <ScheduleScreen unit={place.unit} title={false} density={compact} live={false} />;
    case 'team': return <TeamScreen key={place.id} id={place.id} density={compact} />;
    case 'player': return <PlayerScreen key={place.id} team={place.team} id={place.id} roster={!teamOnLeft} density={compact} />;
    case 'match': return <PlaceScreen place={place} density={compact} />;
    case 'account': return <PlaceScreen place={place} density={compact} />;
    default: return <PlaceScreen place={place} title={false} density={compact} />;
  }
}

function Spine({ place, index, name }: { place: Place; index: number; name: string }) {
  const t = useTranslations('v3');
  const season = useSeason();
  const c = useColumns();
  const team = place.kind === 'team' ? season.team(place.id) : place.kind === 'player' ? season.team(place.team) : null;
  const player = place.kind === 'player' ? season.player(place.team, place.id) : null;
  const live = place.kind === 'match' && season.match(place.id)?.status === 'live';
  return (
    <a href={c.hrefOfColumn(index)} aria-label={t('unfold', { name })} title={name} className="kol-spine h-full w-full flex flex-col items-center gap-3 pt-3 pb-4"
      onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); c.setFocus(index); }}>
      {player ? <PlayerAvatar player={player} size={26} /> : team ? <TeamCrest team={team} size={26} /> : live ? <LiveDot className="mt-2" /> : <span className="h-[26px]" aria-hidden />}
      <span className="kol-spine-name flex-1 min-h-0 overflow-hidden">{name}</span>
    </a>
  );
}

function Ruler({ place, index, name, last, filtering, setFiltering, filter, setFilter }: {
  place: Place; index: number; name: string; last: boolean; filtering: boolean; setFiltering: (b: boolean) => void; filter: string; setFilter: (s: string) => void;
}) {
  const t = useTranslations('v3');
  const season = useSeason();
  const c = useColumns();
  const pinned = c.trail.pins[index];
  const entity = ENTITY.has(place.kind);
  const { prev, next } = entity || place.kind === 'stats-page' || place.kind === 'group' ? neighbours(season, place) : { prev: null, next: null };
  const step = (to: Place | null, label: string, Icon: typeof ChevronLeft) => (
    to ? <PlaceLink to={to} aria-label={`${label}: ${titleOf(season, to)}`} title={titleOf(season, to)} className="kol-tool" onClick={(e) => { if (e.button !== 0 || e.metaKey || e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); c.openFrom(index - 1, to); }}><Icon className="w-4 h-4" aria-hidden /></PlaceLink>
      : <span className="kol-tool opacity-25" aria-hidden><Icon className="w-4 h-4" /></span>
  );
  const canClose = !(c.trail.places.length === 1 && place.kind === 'start');
  return (
    <div className={cn('kol-ruler shrink-0 h-[46px] flex items-center gap-1 pl-4', last ? 'pr-[68px]' : 'pr-1.5')}>
      {(prev || next) && <span className="flex -ml-2 mr-1">{step(prev, t('prev'), ChevronLeft)}{step(next, t('next'), ChevronRight)}</span>}
      {filtering ? (
        <label className="flex-1 min-w-0 flex items-center gap-2">
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--ink-muted)' }} aria-hidden />
          <input autoFocus value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t('filter')} placeholder={name}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setFilter(''); setFiltering(false); } if (e.key === 'Enter') { const a = e.currentTarget.closest('[data-col]')?.querySelector('[data-body] a[href]') as HTMLAnchorElement | null; a?.click(); } }}
            className="flex-1 min-w-0 bg-transparent outline-none text-[14px]" style={{ color: 'var(--ink)' }} />
        </label>
      ) : entity ? <span className="flex-1" /> : (
        <h2 data-screen-title tabIndex={-1} className="kol-title flex-1 min-w-0 truncate">{name}</h2>
      )}
      {FILTERED.has(place.kind) && !filtering && <button type="button" className="kol-tool" aria-label={t('filter')} title={`${t('filter')} (/)`} onClick={() => setFiltering(true)}><Search className="w-4 h-4" aria-hidden /></button>}
      {index > 0 || c.trail.places.length > 1 ? <button type="button" className="kol-tool" aria-pressed={pinned} aria-label={pinned ? t('unpin') : t('pin')} title={pinned ? t('unpin') : t('pin')} onClick={() => c.pinAt(index)} data-on={pinned || undefined}>{pinned ? <PinOff className="w-4 h-4" aria-hidden /> : <Pin className="w-4 h-4" aria-hidden />}</button> : null}
      {canClose && <button type="button" className="kol-tool" aria-label={t('close')} title={`${t('close')}${last ? ' (Esc)' : ''}`} onClick={() => c.closeAt(index)}><X className="w-4 h-4" aria-hidden /></button>}
    </div>
  );
}

/**
 * A new column's body arrives one frame after its frame: the column, its ruler and its slide are
 * on screen at once, and a heavy screen (the crest wall with a team) draws while it slides.
 */
function Later({ children, first }: { children: React.ReactNode; first: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const f = requestAnimationFrame(() => { setTimeout(() => startTransition(() => setReady(true)), 0); });
    return () => cancelAnimationFrame(f);
  }, []);
  return <>{ready ? children : first}</>;
}

export interface ColumnProps { place: Place; index: number; x: number; w: number; spine: boolean; last: boolean; teamOnLeft: boolean; flash: number; entering: boolean }

export function Column({ place, index, x, w, spine, last, teamOnLeft, flash, entering }: ColumnProps) {
  const season = useSeason();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLSpanElement>(null);
  const was = useRef<{ x: number; spine: boolean } | null>(null);
  const [filter, setFilter] = useState('');
  const [filtering, setFiltering] = useState(false);
  const name = columnName(season, place);

  // The column glides from where it was drawn to its new place; a new one slides out from under its left neighbour.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const before = was.current;
    was.current = { x, spine };
    if (reduced) return;
    if (!before) {
      if (!entering) return;
      inner.current?.animate([{ transform: `translateX(${-Math.min(w, 260)}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      return;
    }
    if (before.spine !== spine) inner.current?.animate([{ opacity: 0, transform: spine ? 'translateX(-8px)' : 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
    const current = new DOMMatrixReadOnly(getComputedStyle(el).transform === 'none' ? undefined : getComputedStyle(el).transform).m41;
    const dx = before.x + current - x;
    el.getAnimations().forEach((a) => a.cancel());
    if (Math.abs(dx) > 0.5) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }, [x, spine, w, reduced, entering]);

  // A column only brought into view lights up once.
  useLayoutEffect(() => {
    if (!flash || reduced) return;
    lit.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 800, easing: 'ease-out' });
  }, [flash, reduced]);

  return (
    <section ref={ref} data-col={index} aria-label={name} className={cn('kol-col absolute top-0 h-full', spine && 'kol-col-spine', last && 'kol-col-last')} style={{ left: x, width: w }}>
      <div ref={inner} className="h-full w-full overflow-hidden flex flex-col">
        {spine ? <Spine place={place} index={index} name={name} /> : (
          <ColumnScope index={index}>
            <Ruler place={place} index={index} name={name} last={last} filtering={filtering || !!filter} setFiltering={setFiltering} filter={filter} setFilter={setFilter} />
            <div data-body className="flex-1 min-h-0" onKeyDown={(e) => { if (e.key === '/' && FILTERED.has(place.kind) && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); setFiltering(true); } }}>
              <Later first={place.kind === 'teams' ? <div className="h-full overflow-hidden"><TeamsList filter={filter} /></div> : null}><Body place={place} width={w} filter={filter} teamOnLeft={teamOnLeft} /></Later>
            </div>
          </ColumnScope>
        )}
      </div>
      <span ref={lit} aria-hidden className="kol-lit" />
    </section>
  );
}
