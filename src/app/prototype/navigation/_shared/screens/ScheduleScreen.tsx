'use client';

// Terminarz, as the live section draws it: what is on, the strip of steps, hairline rows in columns
// (divisions, a Swiss round, or calendar days). The step is in the address, so it can be shared.

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useLayoutEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useMyTeam, useNow, useSeason } from '../context';
import { PlaceLink } from '../nav';
import { FitText, Label, LiveBadge, useBox } from '../pieces/basics';
import { LiveScore, MatchLine, MatchRow, untilText } from '../pieces/matches';
import type { Season, SeasonMatch, Unit } from '../season/season';
import { roundName } from '../season/rounds';
import { words } from '../season/time';
import { t } from '../text';
import { NotFoundScreen } from './NotFoundScreen';
import { Screen, type ScreenProps } from './Screen';

function NowLine() {
  const season = useSeason();
  const now = useNow(30_000);
  const team = useMyTeam();
  const live = season.live;
  const mine = team ? season.nextOf(team.id) : null;
  const shown = mine?.status === 'upcoming' ? mine : season.nextMatch;
  if (live.length) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[14px]">
        {live.slice(0, 3).map((m, i) => <span key={m.id} className={cn(i > 0 && 'max-md:!hidden', 'inline-flex flex-wrap items-center justify-center gap-x-3')}><LiveScore match={m} /><MatchLine match={m} className="font-bold" /></span>)}
        {live.length > 3 && <LiveBadge className="max-md:hidden">+{live.length - 3}</LiveBadge>}
        {live.length > 1 && <LiveBadge className="md:hidden">+{live.length - 1}</LiveBadge>}
      </div>
    );
  }
  if (!shown) return null;
  const w = shown.at === null ? null : words(shown.at, season.zone);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[14px]">
      <span style={{ color: 'var(--ink-muted)' }}>{shown === mine ? t('schedule.mine') : t('schedule.next')}</span>
      <MatchLine match={shown} className="font-bold" />
      {w && <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>{w.weekday} {w.date} <span style={{ color: 'var(--ink-heading)' }}>{untilText(shown.at!, now)}</span></span>}
      {shown.a && shown.b && <PlaceLink to={{ kind: 'prep', pair: [season.team(shown.a)!.slug, season.team(shown.b)!.slug] }} className="font-bold hover:underline underline-offset-4" style={{ color: 'var(--ink-heading)' }}>{t('schedule.prep')}</PlaceLink>}
    </div>
  );
}

/** The whole schedule as a row of steps; each shows how much of it is played. */
export function UnitStrip({ units, from, span, className }: { units: readonly Unit[]; from: number; span: number; className?: string }) {
  const season = useSeason();
  const ref = useRef<HTMLDivElement>(null);
  const smooth = useRef(false);
  useLayoutEffect(() => {
    const el = ref.current;
    const at = el?.querySelector<HTMLElement>(`[data-u="${from}"]`);
    if (!el || !at) return;
    el.scrollTo({ left: at.offsetLeft - (el.clientWidth - at.offsetWidth * span) / 2, behavior: smooth.current ? 'smooth' : 'auto' });
    smooth.current = true;
  }, [from, span]);
  const groups: { name: string; items: { u: Unit; i: number }[] }[] = [];
  units.forEach((u, i) => { const last = groups.at(-1); if (last?.name === u.group) last.items.push({ u, i }); else groups.push({ name: u.group, items: [{ u, i }] }); });
  const todayUnit = season.units[season.unitIndex];
  return (
    <div ref={ref} className={cn('relative overflow-x-auto nav-noscroll', className)}>
      <div className="flex gap-5 w-max mx-auto px-1">
        {groups.map((g) => (
          <div key={g.name + g.items[0].i} className="shrink-0">
            <div className="text-[11px] mb-1 text-center whitespace-nowrap first-letter:uppercase" style={{ color: 'var(--ink-muted)' }}>{groups.length > 1 || g.items[0].u.shortSub ? g.name : ' '}</div>
            <div className="flex gap-1">
              {g.items.map(({ u, i }) => {
                const done = u.matches.filter((m) => m.status === 'done').length;
                const on = i >= from && i < from + span;
                return (
                  <PlaceLink key={u.key} to={u.place} replace data-u={i} title={u.label} className="relative w-12 pt-1.5 pb-2 flex flex-col items-center hover:bg-[var(--wash)] focus-visible:bg-[var(--wash)] outline-none focus-visible:ring-2 ring-[var(--accent)]" style={on ? { background: 'var(--accent-wash)' } : undefined}>
                    {u.shortSub && <span className="text-[11px] leading-none mb-0.5" style={{ color: 'var(--ink-muted)' }}>{u.shortSub}</span>}
                    <span className="text-[14px] font-bold tabular-nums leading-tight" style={{ color: on ? 'var(--ink-heading)' : 'var(--ink)' }}>{u.short}</span>
                    <span className="mt-1.5 h-[3px] w-7" style={{ background: 'var(--line)' }}><span className="block h-full" style={{ width: `${u.matches.length ? (done / u.matches.length) * 100 : 0}%`, background: on ? 'var(--accent)' : 'var(--ink-muted)' }} /></span>
                    {u.matches.some((m) => m.status === 'live') && <span className="nav-live-dot absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
                    {u === todayUnit && <span className="sr-only">{t('common.today')}</span>}
                  </PlaceLink>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

interface Column { key: string; title: string; sub?: string; color?: string; matches: SeasonMatch[] }

function tagOf(season: Season, m: SeasonMatch, calendar: boolean): string | undefined {
  if (m.stageKind === 'bracket') return roundName(m, season);
  return calendar && season.has.groups && m.groupId ? season.world.groupById.get(m.groupId)?.name : undefined;
}

const TIER = ['#d9a514', '#8a97a6', '#b9713a'];

function columnsOf(season: Season, shown: readonly Unit[]): Column[] {
  if (season.format === 'mmr-limited') {
    return shown.map((u) => { const w = words(u.matches[0].at!, season.zone); return { key: u.key, title: w.weekdayLong, sub: w.date, matches: u.matches }; });
  }
  const [unit] = shown;
  if (!unit) return [];
  if (season.format === 'league' && unit.matches.some((m) => m.groupId)) {
    return season.tables.map(({ group }, i) => ({ key: group.id, title: group.name, color: TIER[i], matches: unit.matches.filter((m) => m.groupId === group.id) }));
  }
  return [{ key: unit.key, title: unit.label, matches: unit.matches }];
}

function records(season: Season, m: SeasonMatch): { a: string; b: string } | undefined {
  if (m.stageKind !== 'swiss') return undefined;
  const text = (id: string | null) => {
    if (!id) return '';
    const before = season.matchesOf(id).filter((x) => x.stageKind === 'swiss' && x.round < m.round && x.status === 'done');
    const w = before.filter((x) => x.winnerId === id).length;
    return before.length ? `${w}:${before.length - w}` : '';
  };
  return { a: text(m.a), b: text(m.b) };
}

function Arrow({ to, side, label }: { to: Unit | undefined; side: 'left' | 'right'; label: string }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  const cls = 'w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0';
  if (!to) return <span className={cls} aria-hidden />;
  return <PlaceLink to={to.place} replace aria-label={`${label}: ${to.label}`} title={to.label} className={cn(cls, 'hover:bg-[var(--wash)]')} style={{ border: '1px solid var(--line)', color: 'var(--ink-heading)' }}><Icon className="w-5 h-5" aria-hidden /></PlaceLink>;
}

/**
 * `live={false}`: without the line of what is on now, for a design that shows the live or next match itself.
 * `strip={false}`: without the strip of steps and its arrows, for a design that draws the steps in its own frame.
 * `column`: the narrowest a column of days may be (px); wider gives fewer, wider days.
 * `heading={false}`: without the step's name and its count of played matches, for a design whose own strip is the heading.
 */
export function ScheduleScreen({ unit: key, live = true, strip = true, column = 420, heading = true, ...props }: ScreenProps & { unit?: string; live?: boolean; strip?: boolean; column?: number; heading?: boolean }) {
  const season = useSeason();
  const [ref, box] = useBox<HTMLDivElement>();
  const units = season.units;
  const calendar = season.format === 'mmr-limited';
  const span = calendar ? Math.max(1, Math.min(4, units.length, Math.floor((box.w || column) / column))) : 1;
  const chosen = key ? units.indexOf(season.unit(key)!) : season.unitIndex;
  if (key && chosen < 0) return <NotFoundScreen {...props} />;
  const from = Math.max(0, Math.min(chosen - Math.floor((span - 1) / 2), units.length - span));
  const shown = units.slice(from, from + span);
  const unit = shown[0];
  const columns = columnsOf(season, shown);
  const wide = !calendar && columns.length === 1 && columns[0].matches.length > 3 && box.w >= 980;
  const played = unit?.matches.filter((m) => m.status === 'done').length ?? 0;
  return (
    <Screen {...props} heading={t('places.schedule')} under={live ? <div className="mt-3"><NowLine /></div> : null}>
      <div ref={ref}>
        {units.length === 0 ? (
          <p className="py-16 flex flex-col items-center gap-3 text-center" style={{ color: 'var(--ink-muted)' }}><CalendarDays className="w-8 h-8" aria-hidden />{t('schedule.empty')}</p>
        ) : (
          <>
            {strip && <div className="flex items-center gap-2">
              <Arrow to={units[from - 1]} side="left" label={t('schedule.earlier')} />
              <UnitStrip units={units} from={from} span={span} className="flex-1 min-w-0" />
              <Arrow to={units[from + span]} side="right" label={t('schedule.later')} />
            </div>}
            {!calendar && unit && heading && (
              <div className={cn('flex items-baseline gap-3 mb-3', strip ? 'mt-5' : 'mt-1')}>
                <h2 className="font-logik-extended-bold uppercase text-xl sm:text-2xl leading-none" style={{ color: 'var(--ink-title)' }}>{unit.label}</h2>
                {unit.matches.length > 0 && <span className="ml-auto text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{t('schedule.played')} <span style={{ color: 'var(--ink-heading)' }}>{played}</span> / {unit.matches.length}</span>}
              </div>
            )}
            {unit?.pending ? (
              <div className="py-16 text-center">
                <p className="font-logik-extended-bold uppercase text-2xl" style={{ color: 'var(--ink-heading)' }}>{t('schedule.pendingTitle')}</p>
                <p className="mt-2" style={{ color: 'var(--ink-muted)' }}>{t('schedule.pending', { n: unit.pending + 1, prev: unit.pending })}</p>
              </div>
            ) : (
              <div key={unit?.key} className={cn('grid gap-x-10 gap-y-8 nav-in', calendar && 'mt-5')} style={{ gridTemplateColumns: `repeat(${box.w < 640 ? 1 : Math.min(columns.length, Math.max(1, Math.floor(box.w / Math.min(380, column))))}, minmax(0, 1fr))` }}>
                {columns.map((c) => (
                  <section key={c.key} className="min-w-0">
                    {(calendar || columns.length > 1) && (calendar ? (
                      <div className="pb-1.5 mb-1 flex items-baseline gap-3" style={{ borderBottom: '1px solid var(--line)' }}>
                        <h2 className="min-w-0 flex-1"><FitText text={c.title} max={25} min={16} className="font-logik-extended-bold uppercase" style={{ color: 'var(--ink-heading)' }} /></h2>
                        <span className="text-[13px] tabular-nums" style={{ color: 'var(--ink-muted)' }}>{c.sub}</span>
                      </div>
                    ) : <Label color={c.color} right={c.matches.length ? t('common.matches', { n: c.matches.length }) : undefined}>{c.title}</Label>)}
                    <div className={cn(wide && 'grid grid-flow-col gap-x-10')} style={wide ? { gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gridTemplateRows: `repeat(${Math.ceil(c.matches.length / 2)}, auto)` } : undefined}>
                      {c.matches.map((m) => <MatchRow key={m.id} match={m} tag={tagOf(season, m, calendar)} showDay={!calendar} records={records(season, m)} />)}
                    </div>
                    {!c.matches.length && <p className="py-4 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('schedule.emptyDay')}</p>}
                  </section>
                ))}
              </div>
            )}
            {unit && unit.byes.length > 0 && <p className="mt-5 text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('schedule.byes', { n: unit.byes.length })}: <span style={{ color: 'var(--ink)' }}>{unit.byes.map((id) => season.team(id)?.name).join(', ')}</span></p>}
          </>
        )}
      </div>
    </Screen>
  );
}
