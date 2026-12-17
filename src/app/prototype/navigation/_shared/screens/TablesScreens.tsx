'use client';

// Tables or groups, one group with its crossbox, and the LAN qualifier's three views.

import React, { useRef } from 'react';
import { FormatFlow } from '@/components/format-preview/FormatFlow';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import type { Place } from '../places';
import { Crossbox, FullTable, groupColor, PlainTable } from '../pieces/GroupTable';
import { Empty, Label, TeamCrest, useBox } from '../pieces/basics';
import { siblingsOf } from '../season/resolve';
import { tablesName } from '../season/search';
import type { Season } from '../season/season';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, viewClass, viewStyle, Views, type ScreenProps } from './Screen';

const VIEW_NAME: Partial<Record<Place['kind'], string>> = { swiss: 'places.swiss', lan: 'places.lan', bracket: 'places.bracket' };
const viewLabel = (season: Season, p: Place) => (VIEW_NAME[p.kind] ? t(VIEW_NAME[p.kind]!) : season.has.lan ? t('places.table') : tablesName(season));

/**
 * What stands under a tables screen's heading: its views (`views` true or left out), nothing (false),
 * or a design's own selector (any other node).
 */
export function viewsOf(views: React.ReactNode, place: Place): React.ReactNode {
  if (views === false || views === null) return null;
  return views === undefined || views === true ? <TableViews place={place} /> : views;
}

/** Swiss, table, LAN; or groups and playoffs. */
export function TableViews({ place }: { place: Place }) {
  const season = useSeason();
  const views = siblingsOf(season, place);
  return (
    <Views views={views.map((p) => ({ id: p.kind, label: viewLabel(season, p) }))} current={place.kind}
      render={(id, label, on) => <PlaceLink to={views.find((v) => v.kind === id)!} className={viewClass(on)} style={viewStyle(on)}>{label}</PlaceLink>} />
  );
}

function TeamsInstead() {
  const season = useSeason();
  if (!season.teams.length) return <Empty>{t('tables.beforeDraw')}</Empty>;
  return (
    <div>
      <p className="text-center mb-5" style={{ color: 'var(--ink-muted)' }}>{t('tables.beforeDraw')}</p>
      <ul className="mx-auto max-w-5xl grid gap-x-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {season.teams.map((x) => <li key={x.id} style={{ borderBottom: '1px solid var(--line)' }}><PlaceLink to={x.place} className="flex items-center gap-3 py-2 px-1 hover:bg-[var(--wash)]"><TeamCrest team={x} size={28} /><span className="min-w-0 [overflow-wrap:anywhere]">{x.name}</span></PlaceLink></li>)}
      </ul>
    </div>
  );
}

export function TablesScreen(props: ScreenProps & { views?: React.ReactNode }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const place: Place = { kind: 'tables' };
  const heading = season.has.lan ? t('places.table') : tablesName(season);
  const under = viewsOf(props.views, place);
  if (season.has.lan && season.lan) return <Screen {...props} heading={heading} under={under} className="flex justify-center"><LanTable /></Screen>;
  const n = season.tables.length;
  return (
    <Screen {...props} heading={heading} under={under}>
      {n === 0 ? <TeamsInstead /> : (
        <div className={cn('mx-auto grid gap-x-12 gap-y-10 grid-cols-1', n > 1 && 'md:grid-cols-2', n > 2 && 'lg:grid-cols-3', n === 1 ? 'max-w-3xl' : n === 2 ? 'max-w-5xl' : 'max-w-7xl')}>
          {season.tables.map((x) => <PlainTable key={x.group.id} table={x} heading={n > 1} mine={mine} />)}
        </div>
      )}
    </Screen>
  );
}

/** The qualifier's order, as the live table draws it: places that are certain, then the other teams by their record so far. */
function LanTable() {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  if (!season.lan) return null;
  const { sim, after } = season.lan;
  const certain = sim.placements.flatMap((p) => { const team = p.round <= after ? season.team(p.teamId) : null; return team ? [{ team, label: p.label, lan: p.lan }] : []; });
  const done = new Set(certain.map((x) => x.team.id));
  const record = (id: string) => { const r = season.matchesOf(id).filter((m) => m.stageKind === 'swiss' && m.status === 'done'); const w = r.filter((m) => m.winnerId === id).length; return { w, l: r.length - w }; };
  const open = season.world.teams.filter((x) => x.group && !done.has(x.id)).map((team) => ({ team, ...record(team.id) })).sort((x, y) => y.w - x.w || x.l - y.l || x.team.name.localeCompare(y.team.name, 'pl'));
  const rows = [...certain.map((x) => ({ ...x, ...record(x.team.id) })), ...open.map((x) => ({ ...x, label: '', lan: false }))];
  return (
    <ol className="w-full max-w-3xl">
      {rows.map(({ team, label, lan, w, l }) => (
        <li key={team.id} style={{ borderBottom: '1px solid var(--line)', background: team.id === mine ? 'var(--accent-wash)' : undefined }}>
          <PlaceLink to={team.place} className="flex items-center gap-3 px-2 min-h-[46px] hover:bg-[var(--wash)]">
            {certain.length > 0 && <span className="w-14 shrink-0 font-logik-extended-bold tabular-nums text-lg" style={{ color: lan ? 'var(--win)' : 'var(--ink-muted)' }}>{label}</span>}
            <TeamCrest team={team} size={30} /><span className="flex-1 min-w-0 text-base sm:text-lg [overflow-wrap:anywhere]">{team.name}</span>
            {lan && <span className="font-logik-extended-bold text-xs tracking-widest" style={{ color: 'var(--win)' }}>LAN</span>}
            <span className="w-14 text-right font-logik-extended-bold tabular-nums text-lg" style={{ color: 'var(--ink-title)' }}>{w}–{l}</span>
          </PlaceLink>
        </li>
      ))}
    </ol>
  );
}

/** `views`: a design's own selector instead of the heading with the other groups. */
export function GroupScreen({ id, views, ...props }: ScreenProps & { id: string; views?: React.ReactNode }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const table = season.table(id);
  if (!table) return <NotFoundScreen {...props} />;
  const color = groupColor(table.group, season.has.divisions);
  return (
    <Screen {...props} title={false} heading={table.group.name}
      under={views !== undefined ? views : props.title === false ? null : (
        <div className="flex items-center gap-4 pb-3" style={{ borderBottom: '1px solid var(--line)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {table.group.medalUrl && <img src={table.group.medalUrl} alt="" className="w-11 h-11 sm:w-14 sm:h-14 object-contain" />}
          <h1 data-screen-title tabIndex={-1} className="text-2xl sm:text-4xl font-logik-extended-bold uppercase" style={{ color }}>{table.group.name}</h1>
          <nav className="ml-auto flex flex-wrap justify-end gap-x-4">
            {season.tables.filter((x) => x !== table).map((x) => <PlaceLink key={x.group.id} to={x.group.place} className="inline-flex items-center min-h-[44px] px-1 text-sm uppercase hover:underline underline-offset-4" style={{ color: 'var(--ink-muted)' }}>{x.group.name}</PlaceLink>)}
          </nav>
        </div>
      )}>
      <div className="grid gap-x-12 gap-y-10 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] pt-2">
        <FullTable table={table} mine={mine} />
        {season.matches.some((m) => m.groupId === table.group.id) && <div className="min-w-0"><Label>{t('tables.crossbox')}</Label><Crossbox table={table} /></div>}
      </div>
    </Screen>
  );
}

/** The id of the match whose card was clicked in a live chart: it is in the card's props and nowhere in the DOM. */
export function matchIdOfCard(target: EventTarget): string | null {
  let el = target as HTMLElement | null;
  while (el && !el.classList.contains('cursor-pointer')) el = el.parentElement;
  if (!el) return null;
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  type Fiber = { memoizedProps?: { m?: { id?: string }; match?: { id?: string } } | null; return: Fiber | null };
  let fiber = key ? (el as unknown as Record<string, Fiber>)[key] : null;
  for (let i = 0; fiber && i < 12; i++, fiber = fiber.return) {
    const id = fiber.memoizedProps?.m?.id ?? fiber.memoizedProps?.match?.id;
    if (id) return id;
  }
  return null;
}

/** The live flow chart; a click on a match leads to its place instead of opening the old window. */
export function SwissScreen(props: ScreenProps & { views?: React.ReactNode }) {
  const season = useSeason();
  const nav = useNav();
  const down = useRef<{ x: number; y: number } | null>(null);
  const [ref, box] = useBox<HTMLDivElement>();
  const place: Place = { kind: 'swiss' };
  return (
    <Screen {...props} heading={t('places.swiss')} under={viewsOf(props.views, place)} scroll={false} gutter={false}>
      {!season.lan ? <TeamsInstead /> : (
        <div ref={ref} className="h-full min-h-[460px] px-3"
          onPointerDownCapture={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
          onClickCapture={(e) => {
            const moved = down.current && Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) > 6;
            const m = season.match(matchIdOfCard(e.target) ?? '');
            if (!m) return;
            e.stopPropagation();
            if (!moved) nav.go(m.place);
          }}>
          {/* Never smaller than readable: a low pane scrolls the chart instead. */}
          <div className="h-full overflow-y-auto nav-scroll"><div style={{ height: Math.max(box.h, 620) }}><FormatFlow sim={season.lan.sim} after={season.lan.after} embedded /></div></div>
        </div>
      )}
    </Screen>
  );
}
