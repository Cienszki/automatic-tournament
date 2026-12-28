'use client';

// Tabela (WP-83): every group's standings side by side, filling the page's column; one group with its
// crossbox; the LAN qualifier's tables; the Swiss chart; and before the draw, the format as it will be.

import React, { useEffect, useState } from 'react';
import { useMyTeam, useSeason } from '../context';
import { PlaceLink } from '../nav';
import type { Place } from '../places';
import { Crossbox, dash, GroupStandings, groupColor, PlaceMark, StandingsTable, TableHeading, type Column } from '../pieces/GroupTable';
import { Empty, TeamCrest } from '../pieces/basics';
import { siblingsOf } from '../season/resolve';
import { tablesName } from '../season/search';
import type { Season } from '../season/season';
import { formatPreview, qualifierSections, type Line, type PreviewTable, type QualifierRow } from '../season/tables';
import { words } from '../season/time';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, viewClass, viewStyle, Views, type ScreenProps } from './Screen';
import { SwissChart } from './SwissChart';
import './tables.css';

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

/**
 * Rows tall enough for the tables to fill a computer's window (50 to 76 px; 92 on a tall one), from how many rows the
 * tallest column of the page has: tables side by side (as the grid lays out the page's column, two or
 * three of them) count once, tables one under another add up. None on a phone.
 */
function useRowHeight(sizes: readonly number[]): number | undefined {
  const [win, setWin] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const on = () => setWin({ w: window.innerWidth, h: window.innerHeight });
    on();
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  if (win.w < 1024 || !sizes.length) return undefined;
  const across = sizes.length <= 2 ? sizes.length : 3;
  const lines: number[] = [];
  for (let i = 0; i < sizes.length; i += across) lines.push(Math.max(...sizes.slice(i, i + across)));
  const rows = lines.reduce((a, b) => a + b, 0);
  return Math.round(Math.max(50, Math.min(win.h >= 1300 ? 92 : 76, (win.h - 190 - lines.length * 100) / rows)));
}

export function TablesScreen(props: ScreenProps & { views?: React.ReactNode }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const place: Place = { kind: 'tables' };
  const heading = season.has.lan ? t('places.table') : tablesName(season);
  const under = viewsOf(props.views, place);
  const n = season.tables.length;
  const row = useRowHeight(season.has.lan ? [] : season.tables.map((x) => x.rows.length));
  return (
    <Screen {...props} heading={heading} under={under} className="pt-3">
      {!season.drawn ? <FormatPreviewView />
        : season.has.lan ? <QualifierTables />
        : n === 0 ? <Empty>{t('tables.beforeDraw')}</Empty>
        : <div className="st-grid" data-n={Math.min(n, 3)}>{season.tables.map((x) => <GroupStandings key={x.group.id} table={x} heading={n > 1} mine={mine} row={row} />)}</div>}
    </Screen>
  );
}

// -- The LAN qualifier ----------------------------------------------------------------------------

/** A team's series in this table: the opponent's crest and the score from its side; won in the accent, lost greyed. */
function Series({ row }: { row: QualifierRow }) {
  const season = useSeason();
  return (
    <span className="st-series">
      {row.matches.map((m) => {
        const other = season.team(m.a === row.team.id ? m.b : m.a);
        const own = m.a === row.team.id ? m.scoreA : m.scoreB;
        const them = m.a === row.team.id ? m.scoreB : m.scoreA;
        const won = m.winnerId === row.team.id;
        const live = m.status === 'live';
        return (
          <PlaceLink key={m.id} to={m.place} aria-label={other?.name} data-lost={m.status === 'done' && !won ? '' : undefined}
            style={{ color: live ? 'var(--live)' : won ? 'var(--mark)' : 'var(--ink)' }}>
            <TeamCrest team={other} size={22} />{dash(own ?? 0, them ?? 0)}
          </PlaceLink>
        );
      })}
    </span>
  );
}

const QUALIFIER: Column<QualifierRow>[] = [
  { key: 'wl', head: t('standings.record'), strong: true, cell: (r) => dash(r.w, r.l) },
  { key: 'games', head: t('standings.games'), show: 'opt', cell: (r) => <span style={{ color: 'var(--ink-muted)' }}>{dash(r.gw, r.gl)}</span> },
  { key: 'series', head: t('standings.matches'), show: 'wide', align: 'left', cell: (r) => <Series row={r} /> },
];

/** The qualifier's tables at this moment, each with the line that sends teams on (season/tables.ts). */
function QualifierTables() {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const sections = qualifierSections(season);
  const row = useRowHeight(sections.map((s) => s.rows.length));
  if (!sections.length) return <Empty>{t('tables.beforeDraw')}</Empty>;
  return (
    <div className="st-grid" data-n={Math.min(sections.length, 3)}>
      {sections.map((s) => (
        <section key={s.id} className="min-w-0">
          <TableHeading name={s.name} />
          <StandingsTable rows={s.rows.map((r) => ({ ...r, place: r.place + s.from - 1 }))} columns={QUALIFIER} lines={s.lines} mine={mine} label={s.name} row={row} />
        </section>
      ))}
    </div>
  );
}

// -- One group --------------------------------------------------------------------------------------

/** How far a group is: a league's current matchday, otherwise its matches played of all. */
function groupProgress(season: Season, groupId: string): string {
  const mine = season.matches.filter((m) => m.groupId === groupId && m.status !== 'bye' && m.kind === 'regular');
  const done = mine.filter((m) => m.status === 'done').length;
  const days = [...new Set(mine.map((m) => m.matchday))].filter((d): d is number => d !== null).sort((a, b) => a - b);
  if (season.has.divisions && days.length > 1 && done < mine.length) {
    const now = days.find((d) => mine.some((m) => m.matchday === d && m.status !== 'done')) ?? days[days.length - 1];
    return t('standings.matchdayOf', { n: now, of: days[days.length - 1] });
  }
  return t('standings.playedOf', { n: done, of: mine.length });
}

/** `views`: a design's own selector instead of the heading with the other groups. */
export function GroupScreen({ id, views, ...props }: ScreenProps & { id: string; views?: React.ReactNode }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const table = season.table(id);
  const row = useRowHeight(table ? [table.rows.length] : []);
  if (!table) return <NotFoundScreen {...props} />;
  const color = groupColor(table.group, season.has.divisions);
  const played = season.matches.some((m) => m.groupId === table.group.id);
  return (
    <Screen {...props} title={false} heading={table.group.name} under={views !== undefined && views !== null ? views : null} className="pt-3">
      <h1 data-screen-title tabIndex={-1} className="sr-only">{table.group.name}</h1>
      <div className="grid gap-x-12 gap-y-10 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
        <section className="min-w-0">
          <TableHeading name={table.group.name} color={color} medal={table.group.medalUrl} right={groupProgress(season, table.group.id)} />
          <GroupStandings table={table} mine={mine} heading={false} row={row} />
        </section>
        {played && <div className="min-w-0"><TableHeading name={t('tables.crossbox')} /><Crossbox table={table} cell={row ? Math.min(66, row - 8) : 44} /></div>}
      </div>
    </Screen>
  );
}

// -- Before the draw: the format as it will be --------------------------------------------------------

/** An empty table: its places, a quiet bar for each team to come, its lines. */
function EmptyTable({ table }: { table: PreviewTable }) {
  const heads = [t('standings.played'), t('standings.record'), t('standings.pts')];
  const lineAt = (i: number): Line | undefined => table.lines.find((l) => l.after === i + 1 && i + 1 < table.rows);
  return (
    <section className="min-w-0">
      <TableHeading name={table.name} />
      <div className="st">
        <table aria-label={table.name}>
          <thead><tr><th /><th className="team" />{heads.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: table.rows }, (_, i) => {
              const line = lineAt(i);
              return (
                <React.Fragment key={i}>
                  <tr style={{ borderBottom: '1px solid var(--line)' }}>
                    <td className="place" data-marked={table.marks?.some(Boolean) ? '' : undefined}><PlaceMark mark={table.marks?.[i]} />{i + 1}</td>
                    <td className="w-full"><span className="st-empty" style={{ width: `${30 + ((i * 37) % 30)}%` }} /></td>
                    {heads.map((h) => <td key={h} className="num" style={{ color: 'var(--ink-muted)' }}>–</td>)}
                  </tr>
                  {line && <tr className="st-line" data-tone={line.tone}><td colSpan={2 + heads.length}><div><span>{line.label}</span></div></td></tr>}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** Registration: the season's stages in order, how many places are taken, and the tables empty. */
function FormatPreviewView() {
  const season = useSeason();
  const preview = formatPreview(season);
  const draw = words(season.registration.draw, season.zone);
  const steps = [
    { id: 'registration', name: t('standings.registration'), detail: t('standings.taken', { n: preview.signedUp, of: preview.places }), now: season.phase === 'registration' },
    { id: 'draw', name: t('standings.draw'), detail: `${draw.weekday} ${draw.dateShort}, ${draw.time}`, now: season.phase === 'draw' },
    ...preview.stages.map((s) => ({ id: s.id, name: s.name, detail: s.detail, now: false })),
  ];
  return (
    <div className="pt-4">
      <ol className="st-stages">
        {steps.map((s) => (
          <li key={s.id}>
            <span className="min-w-0">
              <span className="flex items-center gap-2 font-logik-extended-bold uppercase text-[15px] tracking-wide" style={{ color: s.now ? 'var(--mark)' : 'var(--ink-heading)' }}>
                {s.now && <span aria-hidden className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--accent)' }} />}{s.name}
              </span>
              <span className="block text-[13px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>{s.detail}</span>
            </span>
          </li>
        ))}
      </ol>
      {preview.tables.length > 0 && <div className="st-grid" data-n={Math.min(preview.tables.length, 3)}>{preview.tables.map((x) => <EmptyTable key={x.key} table={x} />)}</div>}
    </div>
  );
}

// -- The Swiss chart --------------------------------------------------------------------------------

/** The qualifier as one chart, fitted to the page (SwissChart.tsx). */
export function SwissScreen(props: ScreenProps & { views?: React.ReactNode }) {
  const season = useSeason();
  const place: Place = { kind: 'swiss' };
  return (
    <Screen {...props} heading={t('places.swiss')} under={viewsOf(props.views, place)} scroll={false} gutter={false}>
      {!season.lan ? <FormatPreviewView /> : <SwissChart />}
    </Screen>
  );
}
