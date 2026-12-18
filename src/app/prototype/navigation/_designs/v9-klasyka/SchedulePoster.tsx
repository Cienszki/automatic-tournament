'use client';

// Terminarz on a computer, "Plakat" (WP-76, the owner's choice in WP-79): a round of 3 to 10 matches
// as a fixtures poster that fills the window, the round's name large and the pairs centred under it.
// The rounds stand as folder tabs (FolderTabs.tsx), Swiss rounds and the playoffs in their groups; a
// match opens its sheet as before.

import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { useSideName } from '../../_shared/pieces/matches';
import type { Season, SeasonMatch, Unit } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import { t as shared } from '../../_shared/text';
import { Folder, type FolderTab } from './FolderTabs';

// -- Small parts -----------------------------------------------------------------------------------

/** "pn 20.10 – śr 22.10", or one day. */
export function datesOf(season: Season, u: Unit): string | null {
  const times = u.matches.map((m) => m.at).filter((x): x is number => x !== null);
  if (!times.length) return null;
  const a = words(Math.min(...times), season.zone);
  const b = words(Math.max(...times), season.zone);
  return a.date === b.date ? `${a.weekdayLong} ${a.dateLong}` : `${a.weekday} ${a.dateLong} – ${b.weekday} ${b.dateLong}`;
}

const won = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m[side] && m.winnerId === m[side];
const lost = (m: SeasonMatch, side: 'a' | 'b') => m.status === 'done' && !!m.winnerId && m.winnerId !== m[side];

/** The score, or the time with its day, or "na żywo". */
function Middle({ m, size, day = true }: { m: SeasonMatch; size: number; day?: boolean }) {
  const season = useSeason();
  const w = m.at === null ? null : words(m.at, season.zone);
  if (m.scoreA !== null && m.scoreB !== null) {
    const c = (s: 'a' | 'b') => (won(m, s) ? 'var(--mark)' : m.status === 'live' ? 'var(--ink-heading)' : 'var(--ink-muted)');
    return (
      <span className="flex flex-col items-center leading-none">
        {m.status === 'live' && <span className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.16em] nav-live-dot" style={{ color: 'var(--live)' }}>{shared('common.live')}</span>}
        <span className="font-logik-extended-bold tabular-nums whitespace-nowrap" style={{ fontSize: size }}>
          <span style={{ color: c('a') }}>{m.scoreA}</span><span className="mx-[.18em]" style={{ color: 'var(--ink-muted)' }}>:</span><span style={{ color: c('b') }}>{m.scoreB}</span>
        </span>
        {m.forfeit && <span className="mt-1 text-[10.5px] uppercase tracking-[0.14em]" style={{ color: 'var(--loss)' }}>{shared('common.walkover')}</span>}
      </span>
    );
  }
  if (!w) return <span className="text-[12px] uppercase tracking-[0.12em] text-center" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.toBeSet')}</span>;
  return (
    <span className="flex flex-col items-center leading-none">
      <span className="font-logik-extended-bold tabular-nums" style={{ fontSize: size * 0.72, color: 'var(--ink-heading)' }}>{w.time}</span>
      {day && <span className="mt-1.5 text-[12px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.weekday} {w.date}</span>}
    </span>
  );
}

const linkCls = 'group outline-none focus-visible:ring-2 ring-[var(--accent)] ring-inset transition-colors';

// -- The poster ------------------------------------------------------------------------------------

function PosterLine({ m, size }: { m: SeasonMatch; size: number }) {
  const a = useSideName(m, 'a');
  const b = useSideName(m, 'b');
  const name = (s: 'a' | 'b', text: string) => (
    <span className={cn('min-w-0', s === 'a' && 'text-right')} style={{ opacity: lost(m, s) ? 0.5 : 1 }}>
      <FitText text={text} max={Math.round(size * 0.6)} min={16} className="font-logik-extended-bold uppercase" style={{ color: won(m, s) ? 'var(--mark)' : 'var(--ink-heading)' }} />
    </span>
  );
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'grid items-center gap-4 px-4 rounded-md hover:bg-[var(--wash)]')}
      style={{ gridTemplateColumns: `minmax(0,1fr) ${size}px ${size * 2.6}px ${size}px minmax(0,1fr)`, minHeight: size * 1.3 }}>
      {name('a', a.text)}
      <TeamCrest team={a.team} size={size} />
      <span className="flex justify-center"><Middle m={m} size={size * 0.62} /></span>
      <TeamCrest team={b.team} size={size} />
      {name('b', b.text)}
    </PlaceLink>
  );
}

function Poster({ unit }: { unit: Unit }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const n = Math.max(1, unit.matches.length);
  const size = Math.round(Math.max(34, Math.min(72, ((box.h || 600) - 170) / n / 1.45)));
  const dates = datesOf(season, unit);
  return (
    <div ref={ref} className="flex-1 min-h-0 flex flex-col items-center justify-center py-6">
      <p className="text-[13px] uppercase tracking-[0.3em]" style={{ color: 'var(--accent)' }}>{unit.group}</p>
      <h1 data-screen-title tabIndex={-1} className="mt-2 font-logik-extended-bold uppercase leading-none text-center outline-none" style={{ fontSize: 64, color: 'var(--ink-title)' }}>{unit.label}</h1>
      {dates && <p className="mt-3 text-[16px] tabular-nums first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{dates}</p>}
      <span aria-hidden className="mt-6 mb-5 w-24 h-[3px]" style={{ background: 'var(--accent)' }} />
      <div className="w-full max-w-[1200px] grid gap-1">
        {unit.matches.map((m) => <PosterLine key={m.id} m={m} size={size} />)}
      </div>
    </div>
  );
}

/** Terminarz as the poster, the rounds as folder tabs over it. */
export function SchedulePoster({ at }: { at: number }) {
  const season = useSeason();
  const units = season.units;
  const unit = units[at];
  const long = units.length <= 9;
  const tabs: FolderTab[] = units.map((u, i) => ({
    key: u.key, to: u.place, current: i === at, group: u.group, title: u.label,
    dot: u.matches.some((m) => m.status === 'live'),
    label: long ? u.label : <>{u.shortSub && <span className="text-[10.5px] opacity-70">{u.shortSub}</span>}{u.short}</>,
  }));
  return (
    <div className="v9-sched v9-gutter pt-4 pb-5 flex flex-col min-h-[100vh]">
      <Folder tabs={tabs} label={shared('places.schedule')} scroll className="flex-1 min-h-0 flex flex-col" panelClassName="flex-1 min-h-0 flex flex-col pt-5">
        {!unit ? null : unit.pending ? (
          <div className="flex-1 grid place-items-center text-center">
            <div>
              <p className="font-logik-extended-bold uppercase text-2xl" style={{ color: 'var(--ink-heading)' }}>{shared('schedule.pendingTitle')}</p>
              <p className="mt-2" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.pending', { n: unit.pending + 1, prev: unit.pending })}</p>
            </div>
          </div>
        ) : <div key={unit.key} className="flex-1 min-h-0 flex flex-col nav-in"><Poster unit={unit} /></div>}
        {unit && unit.byes.length > 0 && <p className="mt-4 text-[14px] shrink-0" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
      </Folder>
    </div>
  );
}
