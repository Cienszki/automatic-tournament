'use client';

// Pieces several side variants share (WP-73): a place's icon with its dot, a place's items as rows
// or round chips, the season's stages with their dates and where each opens, and a match as a small
// card. Variants take them through kit.ts.

import { Check, LogIn } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { usePersona, useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { LiveDot, TeamCrest } from '../../_shared/pieces/basics';
import type { Place } from '../../_shared/places';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { NavEntry, NavItem } from '../v9-klasyka';
import { Account, Dot } from '../v9-klasyka/Header';
import { stepsOf, type Step } from '../v9-klasyka/stages';

/** A place's icon, with its dot when something waits there. */
export function PlaceIcon({ entry, size = 19, className }: { entry: NavEntry; size?: number; className?: string }) {
  return (
    <span className={cn('relative shrink-0 inline-grid place-items-center', className)}>
      <entry.Icon style={{ width: size, height: size }} aria-hidden />
      {entry.dot && <Dot className="absolute -top-1 -right-1.5" />}
    </span>
  );
}

/** The account in a narrow rail: a guest gets an icon ("Zaloguj się" does not fit), the others their avatar. */
export function AccountMini() {
  const persona = usePersona();
  if (persona.key !== 'guest') return <Account align="beside" />;
  return <PlaceLink to={{ kind: 'signin' }} title="Zaloguj się" aria-label="Zaloguj się" className="v10-icon !w-9 !h-9" style={{ border: '1px solid var(--line-strong)' }}><LogIn className="w-4 h-4" aria-hidden /></PlaceLink>;
}

/** Items as rows (teams with crests, groups with their colour, stats categories with their pages). */
export function ItemRows({ items, depth = 0, open = 'current', className }: { items: NavItem[]; depth?: number; open?: 'current' | 'all' | 'none'; className?: string }) {
  return (
    <ul className={cn('grid', depth > 0 && 'v10-deeper', className)}>
      {items.map((x) => (
        <li key={x.key}>
          <PlaceLink to={x.place} title={x.sub || x.label} aria-current={x.current ? 'page' : undefined} className={cn('v10-sub', depth > 0 && 'v10-sub-page')}>
            {x.team !== undefined && <TeamCrest team={x.team} size={20} />}
            {x.color && <span aria-hidden className="w-2 h-2 rotate-45 shrink-0" style={{ background: x.color }} />}
            <span className="min-w-0 flex-1 truncate">{x.label}</span>
            {x.live && <span aria-hidden className="nav-live-dot w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
            {x.mine && <Dot />}
          </PlaceLink>
          {x.children && x.children.length > 1 && (open === 'all' || (open === 'current' && x.current)) && <ItemRows items={x.children} depth={depth + 1} open={open} />}
        </li>
      ))}
    </ul>
  );
}

/** Items grouped by their heading ("Rundy", "Playoffy", a month). */
export function groupsOf(items: NavItem[]): { name: string; items: NavItem[] }[] {
  const out: { name: string; items: NavItem[] }[] = [];
  for (const x of items) { const last = out.at(-1); if (last && last.name === (x.group ?? '')) last.items.push(x); else out.push({ name: x.group ?? '', items: [x] }); }
  return out;
}

/** Rounds or days as small chips under their heading. */
export function RoundChips({ items, cols = 4 }: { items: NavItem[]; cols?: number }) {
  return (
    <div className="grid gap-2.5 pt-1 pb-2">
      {groupsOf(items).map((g) => (
        <div key={g.name + g.items[0].key}>
          {g.name && <p className="v10-sub-head">{g.name}</p>}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {g.items.map((x) => (
              <PlaceLink key={x.key} to={x.place} title={x.label} aria-current={x.current ? 'page' : undefined} className={cn('v10-chip relative', x.done && 'v10-chip-done')}>
                {x.sub && <span className="block text-[9.5px] leading-none uppercase opacity-75 mb-0.5">{x.sub}</span>}
                <span className="font-logik-extended-bold tabular-nums text-[12.5px] leading-none">{x.short ?? x.label}</span>
                {x.live && <span aria-hidden className="nav-live-dot absolute top-1 right-1 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
              </PlaceLink>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A place's items the usual way: chips for Terminarz, rows for the others. */
export function Items({ entry, cols, open }: { entry: NavEntry; cols?: number; open?: 'current' | 'all' | 'none' }) {
  if (!entry.items.length) return null;
  return entry.id === 'schedule' ? <RoundChips items={entry.items} cols={cols} /> : <ItemRows items={entry.items} open={open} />;
}

// -- The season's stages -----------------------------------------------------------------------------

export type { Step };
export { stepsOf };

export function useStepName(): (s: Step) => string {
  const t = useTranslations('v9');
  return (s) => (s.kind === 'registration' ? t('stage.registration') : s.kind === 'draw' ? t('stage.draw') : s.kind === 'final' ? t('stage.final') : s.rounds ? t('stage.swiss', { name: 'Swiss', n: s.rounds }) : s.name);
}

export function stepDates(season: Season, s: Step): string {
  const a = words(s.start, season.zone);
  const b = words(s.end, season.zone);
  if (s.kind === 'draw' || s.kind === 'final' || a.date === b.date) return a.dateShort;
  return a.month === b.month ? `${a.day}–${b.dateShort}` : `${a.dateShort} – ${b.dateShort}`;
}

/** Where a stage opens: registration and the draw at the teams, a stage at its first round in Terminarz, the final at its day. */
export function stepPlace(season: Season, s: Step): Place {
  if (s.kind === 'registration') return season.registrationOpen ? { kind: 'account', tab: 'register' } : { kind: 'teams' };
  if (s.kind === 'draw') return { kind: 'teams' };
  const stage = s.id.replace(/:final$/, '');
  const units = season.units.filter((u) => u.matches.some((m) => m.stageId === stage));
  const unit = s.kind === 'final' ? units.at(-1) : units[0];
  return unit?.place ?? { kind: 'schedule' };
}

/** A stage's own rounds (units) in Terminarz, with the Swiss rounds not paired yet (no matches so far). */
export function stepUnits(season: Season, s: Step) {
  const stage = s.id.replace(/:final$/, '');
  const own = season.units.filter((u) => u.matches.some((m) => m.stageId === stage));
  const groups = new Set(own.map((u) => u.group));
  return season.units.filter((u) => own.includes(u) || (u.pending !== undefined && groups.has(u.group)));
}

export function StepMark({ state }: { state: Step['state'] }) {
  return (
    <span aria-hidden className="v10-step-mark" data-state={state}>{state === 'done' && <Check className="w-2.5 h-2.5" />}</span>
  );
}

// -- A match as a small card -----------------------------------------------------------------------

export function MatchCard({ m, className }: { m: SeasonMatch; className?: string }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  const when = m.at !== null ? words(m.at, season.zone) : null;
  const shown = m.status === 'live' || m.status === 'done';
  const row = (team: typeof a, score: number | null, won: boolean) => (
    <span className={cn('flex items-center gap-2 min-w-0', m.status === 'done' && !won && 'opacity-60')}>
      <TeamCrest team={team} size={20} />
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{team?.name ?? 'TBD'}</span>
      {shown && <span className="font-logik-extended-bold tabular-nums text-[13px]" style={{ color: 'var(--ink-heading)' }}>{score ?? 0}</span>}
    </span>
  );
  return (
    <PlaceLink to={m.place} className={cn('v10-match grid gap-1', className)} data-live={m.status === 'live' ? '' : undefined}>
      <span className="flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.1em]" style={{ color: 'var(--ink-muted)' }}>
        {m.status === 'live' ? <><LiveDot /><span className="font-bold" style={{ color: 'var(--live)' }}>Na żywo</span></> : m.status === 'done' ? 'Koniec' : when ? `${when.weekday} ${when.time}` : 'Termin wkrótce'}
      </span>
      {row(a, m.scoreA, m.winnerId === m.a)}
      {row(b, m.scoreB, m.winnerId === m.b)}
    </PlaceLink>
  );
}
