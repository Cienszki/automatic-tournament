'use client';

// The tables at the moment shown, with rows that travel to their new places as time passes: the one
// motion of this design that carries the season itself.

import React from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { Form, Pane, TeamCrest } from '../../_shared/pieces/basics';
import { groupColor, highlightOf } from '../../_shared/pieces/GroupTable';
import { TableViews } from '../../_shared/screens/TablesScreens';
import type { Table } from '../../_shared/season/season';
import { tablesName } from '../../_shared/season/search';
import { t as shared } from '../../_shared/text';

const H = 44;

function Moving({ table, focus, heading }: { table: Table; focus: string | null; heading: boolean }) {
  const season = useSeason();
  const mine = useMyTeam()?.id;
  const lan = season.has.lan;
  const order = [...table.rows].sort((a, b) => a.team.name.localeCompare(b.team.name, 'pl'));
  const color = groupColor(table.group, season.has.divisions);
  return (
    <section className="min-w-0">
      {heading && <PlaceLink to={table.group.place} className="block pb-2 mb-1 text-[18px] font-logik-extended-bold uppercase hover:underline underline-offset-4" style={{ color, borderBottom: '1px solid var(--line)' }}>{table.group.name}</PlaceLink>}
      <div className="flex items-center gap-2 px-2 h-7 text-[11px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>
        <span className="w-6 text-right">#</span><span className="w-7" /><span className="flex-1">{shared('tables.team')}</span>
        <span className="w-8 text-center">{shared('tables.m')}</span><span className="hidden sm:block w-14 text-center">{lan ? '' : shared('tables.form')}</span><span className="w-12 text-right">{lan ? `${shared('tables.w')}–${shared('tables.l')}` : shared('tables.pts')}</span>
      </div>
      {/* Rows in a fixed order in the DOM; their place moves them. */}
      <ol className="relative" style={{ height: table.rows.length * H }}>
        {order.map((r) => {
          const i = table.rows.indexOf(r);
          const mark = highlightOf(table.group, r.place, table.rows.length);
          const on = r.team.id === focus;
          return (
            <li key={r.team.id} className="v7-row absolute inset-x-0" style={{ height: H, transform: `translateY(${i * H}px)`, zIndex: on ? 2 : 1 }}>
              <PlaceLink to={r.team.place} className={cn('flex h-full items-center gap-2 px-2 hover:bg-[var(--wash)]')}
                style={{ borderBottom: '1px solid var(--line)', background: on ? 'var(--accent-wash)' : mine === r.team.id ? 'color-mix(in srgb, var(--accent) 9%, transparent)' : undefined, boxShadow: mark ? `inset 3px 0 0 ${mark}` : undefined }}>
                <span className="w-6 text-right tabular-nums text-[14px]" style={{ color: 'var(--ink-muted)' }}>{r.place}</span>
                <TeamCrest team={r.team} size={26} />
                <span className="flex-1 min-w-0 truncate text-[15px] font-semibold">{r.team.name}</span>
                <span className="w-8 text-center tabular-nums text-[14px]" style={{ color: 'var(--ink-muted)' }}>{r.played}</span>
                <span className="hidden sm:flex w-14 justify-center">{!lan && <Form results={r.form} />}</span>
                <span key={`${r.points}:${r.wins}`} className="v7-count w-12 text-right font-logik-extended-bold tabular-nums text-[17px]" style={{ color: 'var(--ink-title)' }}>{lan ? `${r.wins}–${r.losses}` : r.points}</span>
              </PlaceLink>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function MovingTables({ only, focus }: { only?: string; focus: string | null }) {
  const season = useSeason();
  const tables = only ? season.tables.filter((x) => x.group.id === only || x.group.slug === only) : season.tables;
  const title = only && tables[0] ? tables[0].group.name : season.has.lan ? shared('places.table') : tablesName(season);
  const n = tables.length;
  return (
    <Pane className="overflow-y-auto nav-scroll">
      <div className="site-gutter pt-5 pb-10" style={{ color: 'var(--ink)' }}>
        <h1 data-screen-title tabIndex={-1} className="text-center font-logik-extended-bold uppercase text-3xl md:text-5xl" style={{ color: 'var(--ink-title)' }}>{title}</h1>
        {!only && <TableViews place={{ kind: 'tables' }} />}
        {!n ? <p className="py-16 text-center" style={{ color: 'var(--ink-muted)' }}>{shared('tables.beforeDraw')}</p> : (
          <div className={cn('mx-auto mt-6 grid gap-x-10 gap-y-10 grid-cols-1', n > 1 && 'lg:grid-cols-2', n > 2 && '2xl:grid-cols-3', n === 1 ? 'max-w-3xl' : 'max-w-7xl')}>
            {tables.map((x) => <Moving key={x.group.id} table={x} focus={focus} heading={n > 1 || !!only} />)}
          </div>
        )}
      </div>
    </Pane>
  );
}
