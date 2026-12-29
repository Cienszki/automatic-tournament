'use client';

// Standings tables (WP-83): the place, the crest and the whole name, the numbers that decide the
// order under their names, and the line that says who goes on. A group's table, and its crossbox,
// with every team and match a link. Winners in the theme's accent, losers greyed, never green or red.

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { getDivisionTheme } from '@/lib/division-themes';
import { useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import type { Place } from '../places';
import type { SeasonMatch, Table, TableRow } from '../season/season';
import { marksOf, tableLines, tiesOf, type Line, type Mark, type Tie } from '../season/tables';
import { words } from '../season/time';
import type { Group, Team } from '../season/world';
import { t } from '../text';
import { FitText, TeamCrest } from './basics';
import { Tip } from './tip';
import '../screens/tables.css';

/** A division's own colour (league) or the theme's heading colour. */
export const groupColor = (g: Group, league: boolean): string => (league ? getDivisionTheme(g.color ?? undefined)?.primaryColor ?? g.color ?? 'var(--ink-heading)' : 'var(--ink-heading)');

/** "3–1", with an en dash. */
export const dash = (a: number, b: number): string => `${a}–${b}`;
/** A difference with its sign: "+4", "−2", "0". */
export const signed = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** A column of a standings table. `show`: always, from a medium table (`opt`) or only in a wide one. */
export interface Column<R> { key: string; head: string; cell: (row: R) => React.ReactNode; show?: 'always' | 'opt' | 'wide'; strong?: boolean; align?: 'left' }

interface Row { team: Team; place: number }

/** The organizer's mark at a row's edge, in the organizer's own colour. */
export const PlaceMark = ({ mark }: { mark: Mark | null | undefined }) => (mark ? <span aria-hidden className="st-mark" data-first={mark.first ? '' : undefined} data-last={mark.last ? '' : undefined} style={{ background: mark.color }} /> : null);

const tieNumber = (rule: string, v: number | null) => (v === null ? '' : rule === 'lower_mmr' ? Math.round(v).toLocaleString('pl-PL') : v.toLocaleString('pl-PL'));

/** The teams level on points in their order, with what each rule gave them; what decided is lit. */
function TieNote({ tie, own }: { tie: Tie; own: string }) {
  return (
    <table className="st-tie">
      <thead><tr><th /><th />{tie.rules.map((r) => <th key={r}>{t(`standings.tie.${r}`)}</th>)}</tr></thead>
      <tbody>
        {tie.rows.map((r) => (
          <tr key={r.team.id} data-own={r.team.id === own ? '' : undefined}>
            <td><TeamCrest team={r.team} size={20} /></td>
            <td className="st-tie-name"><span>{r.team.name}</span></td>
            {r.values.map((v, k) => <td key={k} className="st-tie-v" data-by={r.by === k ? '' : undefined}>{tieNumber(tie.rules[k], v)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** The line under row `after`, with what it means. */
function LineRow({ line, span }: { line: Line; span: number }) {
  return <tr className="st-line" data-tone={line.tone}><td colSpan={span}><div><span>{line.label}</span></div></td></tr>;
}

/**
 * A standings table: place, crest and name, then `columns`. A row opens its team; `mine` is marked.
 * A place shared with the row above is not repeated.
 */
export function StandingsTable<R extends Row>({ rows, columns, lines = [], marks, mine, label, row, className }: {
  marks?: readonly (Mark | null)[];
  rows: readonly R[]; columns: readonly Column<R>[]; lines?: readonly Line[]; mine?: string | null; label?: string; className?: string;
  /** A row's height (px) when the page wants the tables to fill the window; 50 by default. */
  row?: number;
}) {
  const big = !!row && row >= 60;
  const nav = useNav();
  const span = 2 + columns.length;
  const cls = (c: Column<R>) => (c.show === 'opt' ? 'opt' : c.show === 'wide' ? 'wide' : undefined);
  return (
    <div className={cn('st', className)} data-big={big ? '' : undefined} style={row ? { ['--st-row' as string]: `${row}px` } : undefined}>
      <table aria-label={label}>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">#</span></th>
            <th scope="col" className="team"><span className="sr-only">{t('tables.team')}</span></th>
            {columns.map((c) => <th key={c.key} scope="col" className={cn(cls(c), c.align === 'left' && 'team')}>{c.head}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <React.Fragment key={r.team.id}>
              <tr className="st-row" data-mine={mine === r.team.id ? '' : undefined} onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button, [role="button"], [tabindex]')) nav.go(r.team.place); }}>
                <td className="place" data-marked={marks?.some(Boolean) ? '' : undefined}><PlaceMark mark={marks?.[i]} />{i > 0 && rows[i - 1].place === r.place ? '' : r.place}</td>
                <td className="w-full max-w-0">
                  <PlaceLink to={r.team.place} className="flex items-center gap-3 min-w-0 py-1">
                    <TeamCrest team={r.team} size={row && row >= 80 ? 56 : big ? 44 : 30} />
                    <FitText text={r.team.name} max={row && row >= 80 ? 25 : big ? 21 : 16} min={12} lines={2} className="font-semibold leading-tight overflow-visible" style={{ color: 'var(--ink)' }} />
                  </PlaceLink>
                </td>
                {columns.map((c) => <td key={c.key} className={cn(c.align === 'left' ? 'px-1.5' : 'num', cls(c), c.strong && 'strong font-logik-extended-bold')}>{c.cell(r)}</td>)}
              </tr>
              {lines.filter((l) => l.after === i + 1 && i + 1 < rows.length).map((l) => <LineRow key={l.label} line={l} span={span} />)}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A table's name over it, a link to its page when it has one. */
export function TableHeading({ name, to, color, medal, right }: { name: string; to?: Place; color?: string; medal?: string | null; /** What stands at its end: how far the group is. */ right?: string }) {
  const inner = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {medal && <img src={medal} alt="" className="h-8 w-8 object-contain" />}
      <h2 className="font-logik-extended-bold" style={{ color: color ?? 'var(--ink-heading)' }}>{name}</h2>
      {right && <span className="ml-auto self-end text-[14px] tabular-nums whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{right}</span>}
    </>
  );
  return to ? <PlaceLink to={to} className="st-head">{inner}</PlaceLink> : <div className="st-head">{inner}</div>;
}

/** A group's columns: played, series won–lost (–drawn), game difference, games, points. */
export function groupColumns(draws: boolean, ties?: ReadonlyMap<string, Tie>): Column<TableRow>[] {
  return [
    { key: 'm', head: t('standings.played'), cell: (r) => r.played },
    { key: 'wl', head: t('standings.record'), cell: (r) => (draws ? `${r.wins}–${r.draws}–${r.losses}` : dash(r.wins, r.losses)) },
    { key: 'diff', head: t('standings.diff'), show: 'opt', cell: (r) => <span style={{ color: 'var(--ink-muted)' }}>{signed(r.gamesWon - r.gamesLost)}</span> },
    { key: 'games', head: t('standings.games'), show: 'wide', cell: (r) => <span style={{ color: 'var(--ink-muted)' }}>{dash(r.gamesWon, r.gamesLost)}</span> },
    { key: 'pts', head: t('standings.pts'), strong: true, cell: (r) => { const tie = ties?.get(r.team.id); return tie ? <Tip tip={<TieNote tie={tie} own={r.team.id} />} className="st-tied">{r.points}</Tip> : r.points; } },
  ];
}

/** A group's whole table with its name and its lines. `heading` false: the page names it. */
export function GroupStandings({ table, mine, heading = true, row, className }: { table: Table; mine?: string | null; heading?: boolean; row?: number; className?: string }) {
  const season = useSeason();
  const draws = table.rows.some((r) => r.draws > 0);
  return (
    <section className={cn('min-w-0', className)}>
      {heading && <TableHeading name={table.group.name} to={table.group.place} color={groupColor(table.group, season.has.divisions)} medal={table.group.medalUrl} />}
      <StandingsTable rows={table.rows} columns={groupColumns(draws, tiesOf(table))} lines={tableLines(season, table)} marks={marksOf(table.group, table.rows.length)} mine={mine} label={table.group.name} row={row} />
    </section>
  );
}

function tone(m: SeasonMatch, teamId: string): { text: string; color: string; wash?: string; lost: boolean } {
  const own = m.a === teamId ? m.scoreA : m.scoreB;
  const other = m.a === teamId ? m.scoreB : m.scoreA;
  const won = m.winnerId === teamId;
  const lost = m.winnerId !== null && !won;
  return { text: `${own}–${other}`, color: won ? 'var(--mark)' : lost ? 'var(--ink-muted)' : 'var(--ink)', wash: won ? 'var(--accent-wash)' : undefined, lost };
}

/** Who played whom: a result from the row's side, or the date of the match to come. Scrolls sideways in a narrow pane, with the first column kept. */
export function Crossbox({ table, cell = 44 }: { table: Table; /** A cell's height (px). */ cell?: number }) {
  const season = useSeason();
  const [at, setAt] = useState<{ row: string; col: string } | null>(null);
  const teams = table.rows.map((r) => r.team);
  const find = (a: string, b: string) => season.h2h(a, b).find((m) => m.groupId === table.group.id && m.kind !== 'tiebreak');
  return (
    <div className="overflow-x-auto nav-scroll" onMouseLeave={() => setAt(null)}>
      <table className="border-collapse w-full">
        <thead>
          <tr>
            <th className="sticky left-0 z-[1] w-12" />
            {teams.map((x) => <th key={x.id} scope="col" className="p-1 min-w-[44px]" style={{ background: at?.col === x.id ? 'var(--wash)' : undefined }}><PlaceLink to={x.place} className="inline-flex"><TeamCrest team={x} size={28} alt={x.name} /></PlaceLink></th>)}
          </tr>
        </thead>
        <tbody>
          {teams.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="sticky left-0 z-[1] p-1 w-12" style={{ background: at?.row === row.id ? 'var(--wash)' : undefined }}><PlaceLink to={row.place} className="inline-flex"><TeamCrest team={row} size={28} alt={row.name} /></PlaceLink></th>
              {teams.map((col) => {
                if (row.id === col.id) return <td key={col.id} style={{ background: 'var(--wash)', border: '1px solid var(--line)' }} />;
                const m = find(row.id, col.id);
                const done = m?.status === 'done' ? tone(m, row.id) : null;
                return (
                  <td key={col.id} className="p-0 text-center" style={{ border: '1px solid var(--line)', background: done?.wash }} onMouseEnter={() => setAt({ row: row.id, col: col.id })}>
                    {m ? (
                      <PlaceLink to={m.place} aria-label={`${row.name} – ${col.name}`} className="flex items-center justify-center text-[14px] font-bold tabular-nums hover:bg-[var(--wash)]" style={{ height: cell, color: done?.color ?? 'var(--ink-muted)' }}>
                        {done ? done.text : m.status === 'live' ? <span style={{ color: 'var(--live)' }}>{m.a === row.id ? `${m.scoreA}–${m.scoreB}` : `${m.scoreB}–${m.scoreA}`}</span> : m.at !== null ? <span className="text-[11px] font-normal">{words(m.at, season.zone).date}</span> : ''}
                      </PlaceLink>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
