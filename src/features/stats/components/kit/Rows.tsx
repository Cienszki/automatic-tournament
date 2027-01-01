'use client';

// The one list of every page: a place, a face or a crest or a hero, a name, a number and a bar under them,
// as a link or as a choice; and the two arrows of a list longer than its room.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { Place } from '@/features/site';
import { mist } from '../mist';
import { useStats, useWords, vars } from '../stats-context';
import { Crest, Face, Fit, HeroIcon, Muted, To, usePlaces } from './parts';

export interface Row {
  id: string;
  place?: number | string;
  /** Whose face, crest or hero stands before the name. */
  player?: string;
  team?: string;
  hero?: number;
  name?: string;
  sub?: string;
  value?: ReactNode;
  /** From 0 to 1. */
  bar?: number;
  color?: string;
  to?: Place | null;
}

export interface RowsProps { rows: Row[]; /** A row's height: pixels, or a length of the style sheet. */ h?: number | string; /** Columns on a computer; a phone has one. */ cols?: number; gap?: number; on?: string; pick?: (id: string) => void; hover?: boolean; subs?: boolean; className?: string }

export function Rows({ rows, h = 44, cols = 1, gap = 40, on, pick, hover, subs = true, className = '' }: RowsProps) {
  return (
    <ol data-keep={pick ? '' : undefined} className={`stat-rows ${className}`} style={vars({ '--cols': cols, '--rows': Math.ceil(rows.length / cols), '--row': typeof h === 'number' ? `${h}px` : h, '--gap': `${gap}px` })}>
      {rows.map((row) => <Item key={row.id} {...{ row, on, pick, hover, subs }} />)}
    </ol>
  );
}

function Item({ row, on, pick, hover, subs }: { row: Row } & Pick<RowsProps, 'on' | 'pick' | 'hover' | 'subs'>) {
  const { person, club, hero } = useStats();
  const at = usePlaces();
  const [p, c] = [person(row.player), club(row.team)];
  const size = 'min(36px, var(--row) - 10px)';
  const inner = (
    <>
      {row.place !== undefined && <span className="stat-row-place">{row.place}</span>}
      {p ? <Face person={p} size={size} /> : c ? <Crest club={c} size={size} /> : row.hero ? <HeroIcon hero={row.hero} size={size} /> : null}
      <span className="stat-row-name">
        <Fit text={row.name ?? p?.name ?? c?.name ?? hero(row.hero ?? 0)} max={16} className="stat-name !font-semibold !text-[color:var(--ink)]" />
        {subs && row.sub && <Fit text={row.sub} max={13} className="stat-row-sub" />}
      </span>
      {row.value !== undefined && <span className="stat-row-value font-logik-extended-bold">{row.value}</span>}
    </>
  );
  const chosen = on === row.id;
  return (
    <li className="stat-li" data-on={chosen ? '' : undefined}>
      {pick
        ? <button type="button" aria-pressed={chosen} className="stat-row" onClick={() => { if (!chosen) mist(() => pick(row.id)); }} onMouseEnter={hover ? () => pick(row.id) : undefined}>{inner}</button>
        : <To to={row.to !== undefined ? row.to : p ? at.player(p.id) : at.team(c?.id)} className="stat-row">{inner}</To>}
      {row.bar !== undefined && <span aria-hidden className="stat-bar" style={{ width: `${Math.max(0, Math.min(1, row.bar)) * 100}%`, ...vars({ '--c': row.color }) }} />}
    </li>
  );
}

/**
 * A long list by pages: the rows of this one, their first place, and the two arrows. `per` may change once
 * the room is measured; another `key` starts again from the first page.
 */
export function usePager<T>(list: readonly T[], per: number, key = ''): { rows: T[]; from: number; pager: ReactNode } {
  const t = useWords();
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [key, per]);
  const pages = Math.max(1, Math.ceil(list.length / Math.max(1, per)));
  const at = Math.min(page, pages - 1);
  const pager = pages < 2 ? null : (
    <span data-keep="" className="stat-pager">
      <button type="button" aria-label={t('previous')} className="stat-quiet" disabled={at === 0} onClick={() => mist(() => setPage(at - 1))}><ChevronLeft aria-hidden /></button>
      <Muted>{t('pageOf', { n: at + 1, all: pages })}</Muted>
      <button type="button" aria-label={t('next')} className="stat-quiet" disabled={at >= pages - 1} onClick={() => mist(() => setPage(at + 1))}><ChevronRight aria-hidden /></button>
    </span>
  );
  return { rows: list.slice(at * per, (at + 1) * per), from: at * per, pager };
}
