'use client';

// Terminarz in v10 (WP-76): five layouts for a round of 3 to 10 matches that fill the window instead
// of standing as a short block at its top. Every one has the rounds as folder tabs (FolderTabs.tsx),
// Swiss rounds and the playoffs in their groups, over one panel; a match opens its sheet as before.
// Chosen by &sched=N (1 when not chosen):
//   1 Wypełnij   rows that share the window's height: big crests, the score in the middle
//   2 Dni        columns by day (or by start time within a day) of tall match cards
//   3 Hit rundy  the round's most important match as a large card, the others in a list beside it
//   4 Karty      two-up cards in the teams' colours with diagonal edges, as on Start
//   5 Plakat     a fixtures poster: the round's name large, the pairs centred under it

import { CHAMFER_CLIP as CHAMFER } from '@/components/ui/chamfer';
import { useLogoColor } from '@/components/teams-section/fit';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { FitText, TeamCrest, useBox } from '../../_shared/pieces/basics';
import { useSideName } from '../../_shared/pieces/matches';
import type { Season, SeasonMatch, Unit } from '../../_shared/season/season';
import { words } from '../../_shared/season/time';
import type { Team } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { Folder, type FolderTab } from './FolderTabs';

export const SCHEDULE_LAYOUTS: Record<number, string> = { 1: 'Wypełnij', 2: 'Dni', 3: 'Hit rundy', 4: 'Karty', 5: 'Plakat' };

// -- Small parts -----------------------------------------------------------------------------------

const PALETTE = ['#d64545', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#00a8a8', '#e2b93b', '#eb5ea8'];

/** A team's colour from its crest, else a steady colour from the palette. */
function useTeamColor(team: Team | null): string {
  const color = useLogoColor(team?.logoUrl ?? undefined);
  if (color) return color;
  if (!team) return 'color-mix(in srgb, var(--ink) 30%, transparent)';
  let h = 0;
  for (const c of team.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** "pn 20.10 – śr 22.10", or one day. */
export function datesOf(season: Season, u: Unit): string | null {
  const times = u.matches.map((m) => m.at).filter((x): x is number => x !== null);
  if (!times.length) return null;
  const a = words(Math.min(...times), season.zone);
  const b = words(Math.max(...times), season.zone);
  return a.date === b.date ? `${a.weekdayLong} ${a.dateLong}` : `${a.weekday} ${a.dateLong} – ${b.weekday} ${b.dateLong}`;
}

/** A word about where a match stands: its playoff code or its group. */
function tagOf(season: Season, m: SeasonMatch): string | null {
  if (m.stageKind === 'bracket') return [shared('schedule.playoffs'), m.code].filter(Boolean).join(' ');
  return season.has.groups && m.groupId ? season.world.groupById.get(m.groupId)?.name ?? null : null;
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

/** One side: crest and name, the winner lit, the loser dimmed. */
function Face({ m, side, crest, text, align = 'left', stack = false }: { m: SeasonMatch; side: 'a' | 'b'; crest: number; text: number; align?: 'left' | 'right' | 'center'; stack?: boolean }) {
  const { team, text: name } = useSideName(m, side);
  return (
    <span className={cn('min-w-0 flex items-center', stack ? 'flex-col gap-2' : 'gap-3', align === 'right' && !stack && 'flex-row-reverse text-right', align === 'center' && 'text-center')}
      style={{ opacity: lost(m, side) ? 0.55 : 1 }}>
      <TeamCrest team={team} size={crest} className="drop-shadow-[0_6px_16px_rgba(0,0,0,.35)]" />
      <span className="min-w-0 flex-1 w-full">
        <FitText text={name} max={text} min={11} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: won(m, side) ? 'var(--mark)' : team ? 'var(--ink-heading)' : 'var(--ink-muted)' }} />
      </span>
    </span>
  );
}

const linkCls = 'group outline-none focus-visible:ring-2 ring-[var(--accent)] ring-inset transition-colors';

/** The panel's top line: the round's dates and how many of its matches are over. */
function Head({ unit, className }: { unit: Unit; className?: string }) {
  const season = useSeason();
  const dates = datesOf(season, unit);
  const played = unit.matches.filter((m) => m.status === 'done').length;
  return (
    <div className={cn('flex items-baseline gap-4 shrink-0', className)}>
      <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase text-[22px] leading-none outline-none" style={{ color: 'var(--ink-title)' }}>{unit.label}</h1>
      {dates && <span className="text-[14px] tabular-nums first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{dates}</span>}
      {unit.matches.length > 0 && <span className="ml-auto text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.played')} <span style={{ color: 'var(--ink-heading)' }}>{played}</span> / {unit.matches.length}</span>}
    </div>
  );
}

// -- 1 Wypełnij ------------------------------------------------------------------------------------

function FillRow({ m, h }: { m: SeasonMatch; h: number }) {
  const season = useSeason();
  const ca = useTeamColor(season.team(m.a));
  const cb = useTeamColor(season.team(m.b));
  const crest = Math.round(Math.max(36, Math.min(104, h * 0.6)));
  const text = Math.round(Math.max(15, Math.min(32, h * 0.2)));
  const tag = tagOf(season, m);
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'relative grid items-center gap-6 px-6 rounded-lg hover:bg-[var(--wash)]')}
      style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(150px, 220px) minmax(0,1fr)', background: `linear-gradient(90deg, color-mix(in srgb, ${ca} 16%, transparent), transparent 38%, transparent 62%, color-mix(in srgb, ${cb} 16%, transparent))` }}>
      <Face m={m} side="a" crest={crest} text={text} align="right" />
      <span className="flex flex-col items-center gap-1">
        {tag && <span className="text-[10.5px] uppercase tracking-[0.16em]" style={{ color: 'var(--ink-muted)' }}>{tag}</span>}
        <Middle m={m} size={Math.round(crest * 0.52)} />
      </span>
      <Face m={m} side="b" crest={crest} text={text} />
    </PlaceLink>
  );
}

function Fill({ unit }: { unit: Unit }) {
  const [ref, box] = useBox<HTMLDivElement>();
  const n = Math.max(1, unit.matches.length);
  const gap = 8;
  const h = box.h ? (box.h - gap * (n - 1)) / n : 90;
  return (
    <div ref={ref} className="flex-1 min-h-0 grid" style={{ gap, gridTemplateRows: `repeat(${n}, minmax(72px, 1fr))` }}>
      {unit.matches.map((m) => <FillRow key={m.id} m={m} h={h} />)}
    </div>
  );
}

// -- 2 Dni -----------------------------------------------------------------------------------------

/** The round's matches by day; within one day, by start time; one time for all, in up to three columns. */
function columnsOf(season: Season, unit: Unit): { key: string; title: string; sub?: string; matches: SeasonMatch[] }[] {
  const by = (f: (m: SeasonMatch) => string) => {
    const out = new Map<string, SeasonMatch[]>();
    for (const m of unit.matches) { const k = f(m); out.set(k, [...(out.get(k) ?? []), m]); }
    return [...out.entries()];
  };
  const days = by((m) => (m.at === null ? '' : words(m.at, season.zone).date));
  if (days.length > 1) return days.map(([k, matches]) => { const w = matches[0].at === null ? null : words(matches[0].at, season.zone); return { key: k || 'none', title: w ? w.weekdayLong : shared('schedule.toBeSet'), sub: w?.dateLong, matches }; });
  const times = by((m) => (m.at === null ? '' : words(m.at, season.zone).time));
  if (times.length > 1) return times.map(([k, matches]) => ({ key: k || 'none', title: k || shared('schedule.toBeSet'), sub: matches[0].at === null ? undefined : words(matches[0].at, season.zone).weekdayLong, matches }));
  const cols = Math.min(3, Math.ceil(unit.matches.length / 3));
  const per = Math.ceil(unit.matches.length / cols);
  const w = unit.matches[0]?.at == null ? null : words(unit.matches[0].at, season.zone);
  return Array.from({ length: cols }, (_, i) => ({ key: String(i), title: i === 0 && w ? `${w.weekdayLong}, ${w.time}` : '', matches: unit.matches.slice(i * per, (i + 1) * per) }));
}

function DayCard({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const ca = useTeamColor(season.team(m.a));
  const cb = useTeamColor(season.team(m.b));
  const tag = tagOf(season, m);
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'relative flex-1 min-h-[150px] flex flex-col justify-center gap-3 px-5 py-4 rounded-xl hover:brightness-110')}
      style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${ca} 22%, var(--ft-panel)), var(--ft-panel) 45%, var(--ft-panel) 55%, color-mix(in srgb, ${cb} 22%, var(--ft-panel)))`, boxShadow: 'inset 0 0 0 1px var(--line)' }}>
      {tag && <span className="absolute top-2.5 right-3 text-[10.5px] uppercase tracking-[0.16em]" style={{ color: 'var(--ink-muted)' }}>{tag}</span>}
      <Face m={m} side="a" crest={64} text={20} />
      <span className="flex items-center gap-3"><span className="h-px flex-1" style={{ background: 'var(--line)' }} /><Middle m={m} size={40} day={false} /><span className="h-px flex-1" style={{ background: 'var(--line)' }} /></span>
      <Face m={m} side="b" crest={64} text={20} />
    </PlaceLink>
  );
}

function Days({ unit }: { unit: Unit }) {
  const season = useSeason();
  const cols = columnsOf(season, unit);
  return (
    <div className="flex-1 min-h-0 grid gap-5" style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(0, 1fr))` }}>
      {cols.map((c) => (
        <section key={c.key} className="min-w-0 flex flex-col gap-3">
          <div className="flex items-baseline gap-2 pb-2" style={{ borderBottom: '2px solid var(--accent)' }}>
            <h2 className="font-logik-extended-bold uppercase text-[18px] first-letter:uppercase" style={{ color: 'var(--ink-heading)' }}>{c.title || ' '}</h2>
            {c.sub && <span className="text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{c.sub}</span>}
            <span className="ml-auto text-[12px]" style={{ color: 'var(--ink-muted)' }}>{shared('common.matches', { n: c.matches.length })}</span>
          </div>
          {c.matches.map((m) => <DayCard key={m.id} m={m} />)}
        </section>
      ))}
    </div>
  );
}

// -- 3 Hit rundy -----------------------------------------------------------------------------------

/** The round's most important match: one on now, else the next to start, else the clash nearest the top of the table. */
function featureOf(season: Season, unit: Unit): { m: SeasonMatch; why: string } | null {
  const live = unit.matches.find((m) => m.status === 'live');
  if (live) return { m: live, why: shared('common.live') };
  const next = unit.matches.filter((m) => m.status === 'upcoming' && m.at !== null).sort((a, b) => a.at! - b.at!)[0];
  if (next) return { m: next, why: shared('schedule.next') };
  const rank = (id: string | null) => (id ? season.rankOf(id) || 99 : 99);
  const top = [...unit.matches].sort((a, b) => rank(a.a) + rank(a.b) - (rank(b.a) + rank(b.b)))[0];
  return top ? { m: top, why: 'Hit rundy' } : null;
}

function Hero({ m, why }: { m: SeasonMatch; why: string }) {
  const season = useSeason();
  const ca = useTeamColor(season.team(m.a));
  const cb = useTeamColor(season.team(m.b));
  const tag = tagOf(season, m);
  const w = m.at === null ? null : words(m.at, season.zone);
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'relative min-h-[360px] flex flex-col overflow-hidden rounded-xl hover:brightness-110')}
      style={{ background: '#0b0b10', color: '#fff' }}>
      <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(100deg, color-mix(in srgb, ${ca} 70%, #000) 0 49.6%, color-mix(in srgb, ${cb} 70%, #000) 50.4% 100%)` }} />
      <span aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.15), rgba(0,0,0,.6))' }} />
      <span className="relative flex items-center gap-3 px-7 pt-6 text-[12px] font-bold uppercase tracking-[0.18em]">
        <span style={{ color: m.status === 'live' ? 'var(--live)' : '#fff' }} className={cn(m.status === 'live' && 'nav-live-dot')}>{why}</span>
        <span className="ml-auto font-normal tracking-[0.12em] text-white/70">{[tag, w && `${w.weekdayLong} ${w.dateLong}`].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="relative flex-1 grid items-center gap-6 px-10 py-8" style={{ gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)', ['--mark' as string]: '#fff', ['--ink-heading' as string]: '#fff', ['--ink-muted' as string]: 'rgba(255,255,255,.7)' }}>
        <Face m={m} side="a" crest={150} text={34} stack align="center" />
        <Middle m={m} size={84} />
        <Face m={m} side="b" crest={150} text={34} stack align="center" />
      </span>
    </PlaceLink>
  );
}

function ListRow({ m }: { m: SeasonMatch }) {
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'flex-1 min-h-[56px] grid items-center gap-3 px-3 rounded-lg hover:bg-[var(--wash)]')}
      style={{ gridTemplateColumns: 'minmax(0,1fr) 92px minmax(0,1fr)', borderBottom: '1px solid var(--line)' }}>
      <Face m={m} side="a" crest={44} text={16} align="right" />
      <span className="flex justify-center"><Middle m={m} size={28} /></span>
      <Face m={m} side="b" crest={44} text={16} />
    </PlaceLink>
  );
}

function Feature({ unit }: { unit: Unit }) {
  const season = useSeason();
  const f = featureOf(season, unit);
  if (!f) return null;
  const rest = unit.matches.filter((m) => m.id !== f.m.id);
  return (
    <div className="flex-1 min-h-0 grid gap-6" style={{ gridTemplateColumns: rest.length ? 'minmax(0, 1.25fr) minmax(0, 1fr)' : '1fr' }}>
      <Hero m={f.m} why={f.why} />
      {rest.length > 0 && <div className="min-w-0 flex flex-col">{rest.map((m) => <ListRow key={m.id} m={m} />)}</div>}
    </div>
  );
}

// -- 4 Karty ---------------------------------------------------------------------------------------

function Card({ m }: { m: SeasonMatch }) {
  const season = useSeason();
  const a = season.team(m.a);
  const b = season.team(m.b);
  const ca = useTeamColor(a);
  const cb = useTeamColor(b);
  const side = (s: 'a' | 'b') => {
    const { team, text } = { team: s === 'a' ? a : b, text: (s === 'a' ? a : b)?.name ?? shared('common.tbd') };
    return (
      <span className={cn('relative z-[1] min-w-0 flex items-center gap-4', s === 'b' && 'flex-row-reverse text-right')} style={{ opacity: lost(m, s) ? 0.6 : 1 }}>
        <TeamCrest team={team} size={88} className="shrink-0 drop-shadow-[0_10px_24px_rgba(0,0,0,.55)]" />
        <span className="min-w-0 flex-1"><FitText text={text} max={22} min={12} lines={2} className="font-logik-extended-bold uppercase leading-tight" style={{ color: '#fff' }} /></span>
      </span>
    );
  };
  const tag = tagOf(season, m);
  return (
    <PlaceLink to={m.place} className={cn(linkCls, 'relative min-h-[150px] grid items-center gap-4 px-7 overflow-hidden hover:brightness-110')}
      style={{ clipPath: CHAMFER, gridTemplateColumns: 'minmax(0,1fr) auto minmax(0,1fr)', background: '#0b0b10', color: '#fff' }}>
      <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(90deg, color-mix(in srgb, ${ca} 78%, #000), color-mix(in srgb, ${ca} 40%, #000) 56%)`, clipPath: 'polygon(0 0, 56% 0, 44% 100%, 0 100%)' }} />
      <span aria-hidden className="absolute inset-0" style={{ background: `linear-gradient(270deg, color-mix(in srgb, ${cb} 78%, #000), color-mix(in srgb, ${cb} 40%, #000) 56%)`, clipPath: 'polygon(56% 0, 100% 0, 100% 100%, 44% 100%)' }} />
      <span aria-hidden className="absolute inset-0" style={{ background: 'rgba(255,255,255,.85)', clipPath: 'polygon(55.8% 0, 56.2% 0, 44.2% 100%, 43.8% 100%)' }} />
      {side('a')}
      <span className="relative z-[1] flex flex-col items-center px-4 py-2 rounded-md" style={{ background: 'rgba(5,5,8,.78)', ['--mark' as string]: '#fff', ['--ink-heading' as string]: '#fff', ['--ink-muted' as string]: 'rgba(255,255,255,.65)' }}>
        <Middle m={m} size={34} />
      </span>
      {side('b')}
      {tag && <span className="absolute top-2 left-1/2 -translate-x-1/2 z-[1] text-[10px] uppercase tracking-[0.16em] text-white/70">{tag}</span>}
    </PlaceLink>
  );
}

function Cards({ unit }: { unit: Unit }) {
  const n = unit.matches.length;
  const cols = n <= 3 ? 1 : 2;
  return (
    <div className="flex-1 min-h-0 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${Math.ceil(n / cols)}, minmax(150px, 1fr))` }}>
      {unit.matches.map((m) => <Card key={m.id} m={m} />)}
    </div>
  );
}

// -- 5 Plakat --------------------------------------------------------------------------------------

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

// -- The page --------------------------------------------------------------------------------------

const LAYOUTS: Record<number, (p: { unit: Unit }) => React.ReactElement | null> = { 1: Fill, 2: Days, 3: Feature, 4: Cards, 5: Poster };

/** Terminarz in one of the five layouts, the rounds as folder tabs over the panel. */
export function ScheduleLayout({ at, layout }: { at: number; layout: number }) {
  const season = useSeason();
  const units = season.units;
  const unit = units[at];
  const Layout = LAYOUTS[layout] ?? Fill;
  const long = units.length <= 9;
  const tabs: FolderTab[] = units.map((u, i) => ({
    key: u.key, to: u.place, current: i === at, group: u.group, title: u.label,
    dot: u.matches.some((m) => m.status === 'live'),
    label: long ? u.label : <>{u.shortSub && <span className="text-[10.5px] opacity-70">{u.shortSub}</span>}{u.short}</>,
  }));
  return (
    <div className="v9-sched site-gutter pt-3 pb-5 flex flex-col min-h-[100vh]">
      <Folder tabs={tabs} label={shared('places.schedule')} scroll className="flex-1 min-h-0 flex flex-col" panelClassName="flex-1 min-h-0 flex flex-col px-6 py-5">
        {unit && layout !== 5 && <Head unit={unit} className="mb-4" />}
        {!unit ? null : unit.pending ? (
          <div className="flex-1 grid place-items-center text-center">
            <div>
              <p className="font-logik-extended-bold uppercase text-2xl" style={{ color: 'var(--ink-heading)' }}>{shared('schedule.pendingTitle')}</p>
              <p className="mt-2" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.pending', { n: unit.pending + 1, prev: unit.pending })}</p>
            </div>
          </div>
        ) : <div key={unit.key} className="flex-1 min-h-0 flex flex-col nav-in"><Layout unit={unit} /></div>}
        {unit && unit.byes.length > 0 && <p className="mt-4 text-[14px] shrink-0" style={{ color: 'var(--ink-muted)' }}>{shared('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
      </Folder>
    </div>
  );
}
