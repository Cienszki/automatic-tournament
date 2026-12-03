'use client';

// A group's full table and its crossbox, as the live site draws them, with every team and match a link.

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { getDivisionTheme } from '@/lib/division-themes';
import { useSeason } from '../context';
import { PlaceLink, useNav } from '../nav';
import type { SeasonMatch, Table, TableRow } from '../season/season';
import { words } from '../season/time';
import type { Group } from '../season/world';
import { t } from '../text';
import { FitText, Form, TeamCrest } from './basics';

/** A division's own colour (league) or the theme's heading colour. */
export const groupColor = (g: Group, league: boolean): string => (league ? getDivisionTheme(g.color ?? undefined)?.primaryColor ?? g.color ?? 'var(--ink-heading)' : 'var(--ink-heading)');

/** The organizer's highlight of a place (promotion, relegation), or none. */
export function highlightOf(group: Group, place: number, total: number): string | null {
  let top = 0;
  let bottom = 0;
  for (const h of group.highlights) {
    if (h.from === 'top') { if (place > top && place <= top + h.count) return h.color; top += h.count; }
    else { if (place > total - bottom - h.count && place <= total - bottom) return h.color; bottom += h.count; }
  }
  return null;
}

function Move({ move }: { move: number }) {
  if (!move) return null;
  return <span className="text-[11px] tabular-nums" style={{ color: move > 0 ? 'var(--win)' : 'var(--loss)' }} aria-label={t('tables.move', { n: move })}>{move > 0 ? '▲' : '▼'}{Math.abs(move)}</span>;
}

/** Names and points only: the look of the home page's tables. */
export function PlainTable({ table, heading = true, mine, className }: { table: Table; heading?: boolean; mine?: string | null; className?: string }) {
  const season = useSeason();
  const color = groupColor(table.group, season.has.divisions);
  return (
    <section className={className}>
      {heading && (
        <PlaceLink to={table.group.place} className="group flex items-center gap-3 pb-3 relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {table.group.medalUrl && <img src={table.group.medalUrl} alt="" className="h-8 w-8 object-contain" />}
          <h2 className="text-xl sm:text-2xl font-logik-extended-bold tracking-wide uppercase" style={{ color }}>{table.group.name}</h2>
          <span className="absolute bottom-0 inset-x-0 h-px" style={{ background: 'var(--line)' }} />
          <span className="absolute bottom-0 left-0 h-px w-0 group-hover:w-full transition-[width] duration-300" style={{ background: color }} />
        </PlaceLink>
      )}
      <ol>
        {table.rows.map((r) => (
          <li key={r.team.id} style={{ borderBottom: '1px solid var(--line)', background: mine === r.team.id ? 'var(--accent-wash)' : undefined }}>
            <PlaceLink to={r.team.place} className="flex items-center gap-3 px-2 py-2.5 hover:bg-[var(--wash)]">
              <span className="flex-1 min-w-0 text-base sm:text-lg font-semibold [overflow-wrap:anywhere]">{r.team.name}</span>
              <Move move={r.move} />
              <span className="w-9 text-right font-logik-extended-bold text-lg sm:text-xl tabular-nums" style={{ color: 'var(--ink-title)' }}>{r.points}</span>
            </PlaceLink>
          </li>
        ))}
      </ol>
    </section>
  );
}

const CELL = 'px-1.5 py-2 text-center tabular-nums text-[14px]';

/** The whole table of a group. */
export function FullTable({ table, mine }: { table: Table; mine?: string | null }) {
  const nav = useNav();
  const num = (r: TableRow): [string, number, string | undefined][] => [['m', r.played, undefined], ['w', r.wins, 'var(--win)'], ['d', r.draws, '#e0a03c'], ['l', r.losses, 'var(--loss)']];
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--ink-muted)' }}>
          <th scope="col" className="w-10 font-normal pb-2 text-right pr-3">#</th>
          <th scope="col" className="font-normal pb-2 text-left">{t('tables.team')}</th>
          {(['m', 'w', 'd', 'l'] as const).map((k) => <th key={k} scope="col" className={cn('font-normal pb-2 w-9', k !== 'm' && 'hidden sm:table-cell')}>{t(`tables.${k}`)}</th>)}
          <th scope="col" className="font-normal pb-2 w-12">{t('tables.pts')}</th>
          <th scope="col" className="font-normal pb-2 w-16 hidden md:table-cell">{t('tables.form')}</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.map((r) => {
          const mark = highlightOf(table.group, r.place, table.rows.length);
          return (
            <tr key={r.team.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) nav.go(r.team.place); }} className="cursor-pointer hover:bg-[var(--wash)]"
              style={{ borderBottom: '1px solid var(--line)', background: mine === r.team.id ? 'var(--accent-wash)' : undefined, boxShadow: mark ? `inset 3px 0 0 ${mark}` : undefined }}>
              <td className="text-right pl-2 pr-3 tabular-nums text-[14px]" style={{ color: 'var(--ink-muted)' }}>{r.place}</td>
              <td className="py-1.5 max-w-0 w-full">
                <PlaceLink to={r.team.place} className="flex items-center gap-3 min-w-0">
                  <TeamCrest team={r.team} size={30} />
                  <FitText text={r.team.name} max={16} min={11} lines={2} className="font-semibold" />
                  <Move move={r.move} />
                </PlaceLink>
              </td>
              {num(r).map(([k, n, color]) => <td key={k} className={cn(CELL, k !== 'm' && 'hidden sm:table-cell')} style={{ color: n ? color : 'var(--ink-muted)' }}>{n}</td>)}
              <td className={cn(CELL, 'font-logik-extended-bold text-[17px]')} style={{ color: 'var(--ink-title)' }}>{r.points}</td>
              <td className={cn(CELL, 'hidden md:table-cell')}><Form results={r.form} /></td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function tone(m: SeasonMatch, teamId: string): { text: string; color: string; wash: string } {
  const own = m.a === teamId ? m.scoreA : m.scoreB;
  const other = m.a === teamId ? m.scoreB : m.scoreA;
  const c = m.winnerId === null ? '#b98612' : m.winnerId === teamId ? 'var(--win)' : 'var(--loss)';
  return { text: `${own}:${other}`, color: c, wash: `color-mix(in srgb, ${c} 16%, transparent)` };
}

/** Who played whom: a result, or the date of the match to come. Scrolls sideways in a narrow pane, with the first column kept. */
export function Crossbox({ table }: { table: Table }) {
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
            {teams.map((x) => <th key={x.id} scope="col" className="p-1 min-w-[44px]" style={{ background: at?.col === x.id ? 'var(--wash)' : undefined }}><PlaceLink to={x.place} title={x.name} className="inline-flex"><TeamCrest team={x} size={28} alt={x.name} /></PlaceLink></th>)}
          </tr>
        </thead>
        <tbody>
          {teams.map((row) => (
            <tr key={row.id}>
              <th scope="row" className="sticky left-0 z-[1] p-1 w-12" style={{ background: at?.row === row.id ? 'var(--wash)' : undefined }}><PlaceLink to={row.place} title={row.name} className="inline-flex"><TeamCrest team={row} size={28} alt={row.name} /></PlaceLink></th>
              {teams.map((col) => {
                if (row.id === col.id) return <td key={col.id} style={{ background: 'var(--wash)', border: '1px solid var(--line)' }} />;
                const m = find(row.id, col.id);
                const done = m?.status === 'done' ? tone(m, row.id) : null;
                return (
                  <td key={col.id} className="p-0 text-center" style={{ border: '1px solid var(--line)', background: done?.wash }} onMouseEnter={() => setAt({ row: row.id, col: col.id })}>
                    {m ? (
                      <PlaceLink to={m.place} title={`${row.name} – ${col.name}`} className="flex h-11 items-center justify-center text-[13px] font-bold tabular-nums hover:bg-[var(--wash)]" style={{ color: done?.color ?? 'var(--ink-muted)' }}>
                        {done ? done.text : m.status === 'live' ? <span style={{ color: 'var(--live)' }}>{m.a === row.id ? `${m.scoreA}:${m.scoreB}` : `${m.scoreB}:${m.scoreA}`}</span> : m.at !== null ? <span className="text-[11px] font-normal">{words(m.at, season.zone).date}</span> : ''}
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
