'use client';

// Terminarz before the draw (WP-82): instead of an empty page, the season's calendar from the
// tournament's dates. The end of sign-ups, the draw, the stage with its rounds (a Swiss), matchdays (a
// league) or weeks (groups), the playoffs or the LAN, and the final, each with its dates and a short
// fact about it; the step we are in marked. The pairs and times come with the draw.

import { useTranslations } from 'next-intl';
import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import type { Season } from '../../_shared/season/season';
import { DAY, dayKey, words } from '../../_shared/season/time';
import { rangeShort } from '../../_shared/season/units';
import type { WorldMatch } from '../../_shared/season/world';
import { t as shared } from '../../_shared/text';
import { stepsOf, type Step } from './stages';

export interface CalendarEntry {
  id: string;
  title: string;
  /** "pt 12 cze, 23:59", "20–26 paź". */
  when: string;
  detail: string | null;
  state: Step['state'];
  /** Rounds, matchdays or weeks of a stage. */
  parts: { label: string; when: string }[];
}

type T = (key: string, values?: Record<string, string | number>) => string;

const range = (list: readonly WorldMatch[], zone: string) => {
  const times = list.map((m) => m.at ?? m.start);
  return rangeShort(Math.min(...times), Math.max(...times), zone);
};
const moment = (at: number, zone: string) => { const w = words(at, zone); return `${w.weekday} ${w.dateShort}, ${w.time}`; };
const day = (at: number, zone: string) => { const w = words(at, zone); return `${w.weekday} ${w.dateShort}`; };

/** Monday of the week of a moment, as a day key. */
function weekOf(at: number, zone: string): string {
  const back = (new Date(dayKey(at, zone)).getUTCDay() + 6) % 7;
  return dayKey(at - back * DAY, zone);
}

function partsOf(season: Season, step: Step, t: T): CalendarEntry['parts'] {
  const zone = season.zone;
  const mine = season.world.matches.filter((m) => m.stageId === step.id && !m.bye && !m.lqSlot?.startsWith('tb'));
  if (!mine.length) return [];
  const by = (key: (m: WorldMatch) => string | number) => {
    const out = new Map<string | number, WorldMatch[]>();
    for (const m of mine) { const k = key(m); out.set(k, [...(out.get(k) ?? []), m]); }
    return [...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  };
  if (mine[0].stageKind === 'swiss') return by((m) => m.round).map(([r, list]) => ({ label: shared('schedule.round', { n: r }), when: range(list, zone) }));
  if (season.format === 'league') return by((m) => m.round * 1000 + (m.matchday ?? 1)).map(([, list]) => ({ label: shared('schedule.matchday', { n: list[0].matchday ?? 1 }), when: range(list, zone) }));
  return by((m) => weekOf(m.at ?? m.start, zone)).map(([, list], i) => ({ label: t('calendar.week', { n: i + 1 }), when: `${range(list, zone)} · ${shared('common.matches', { n: list.length })}` }));
}

/** The calendar of the season, in order, from the tournament's dates. Pure apart from the words. */
export function calendarOf(season: Season, t: T): CalendarEntry[] {
  const zone = season.zone;
  const groups = season.world.groups.length;
  const swiss = season.world.stages.some((s) => s.kind === 'swiss');
  const bestOf = (id: string) => season.world.stages.find((s) => s.id === id)?.bestOf;
  return stepsOf(season).map((step): CalendarEntry => {
    const base = { id: step.id, state: step.state, parts: [] as CalendarEntry['parts'] };
    switch (step.kind) {
      case 'registration': return { ...base, title: t('calendar.registration'), when: moment(step.end, zone), detail: t('stage.signedUp', { n: season.signedUp.length }) };
      case 'draw': return { ...base, title: t('calendar.draw'), when: moment(step.start, zone), detail: swiss ? t('calendar.pairs') : groups > 1 ? t('calendar.groups', { n: groups }) : null };
      case 'final': return { ...base, title: t('stage.final'), when: moment(step.start, zone), detail: null };
      default: {
        const parts = partsOf(season, step, t);
        const bo = bestOf(step.id);
        const facts = [step.rounds ? t('calendar.rounds', { n: step.rounds }) : step.kind === 'stage' && groups > 1 ? t('calendar.groupsIn', { n: groups }) : null, bo ? shared('common.bo', { n: bo }) : null];
        const same = dayKey(step.start, zone) === dayKey(step.end, zone);
        return { ...base, title: step.name, when: same ? day(step.start, zone) : rangeShort(step.start, step.end, zone), detail: facts.filter(Boolean).join(' · ') || null, parts: step.kind === 'bracket' ? [] : parts };
      }
    }
  });
}

export function ScheduleCalendar() {
  const season = useSeason();
  const t = useTranslations('v9');
  const entries = calendarOf(season, t);
  return (
    <div className="v9-fill flex flex-col items-center lg:justify-center px-4 pt-6 pb-10">
      <div className="v9-zoom w-full flex flex-col items-center">
      <h1 data-screen-title tabIndex={-1} className="font-logik-extended-bold uppercase leading-none text-center outline-none text-[19px] lg:text-[34px]" style={{ color: 'var(--ink-title)' }}>{t('calendar.title')}</h1>
      <p className="mt-3 text-center text-[14px]" style={{ color: 'var(--ink-muted)' }}>{t('calendar.note')}</p>
      <ol className="v9-cal mt-8 w-full max-w-[820px]">
        {entries.map((e) => (
          <li key={e.id} className={cn('v9-cal-row grid gap-x-4 lg:gap-x-6', e.state === 'done' && 'opacity-60')} data-state={e.state}>
            <span className="pt-[3px] text-right text-[13px] lg:text-[16px] tabular-nums leading-snug" style={{ color: e.state === 'now' ? 'var(--ink-heading)' : 'var(--ink-muted)' }}>{e.when}</span>
            <span aria-hidden className="v9-cal-mark" />
            <span className="min-w-0 pb-6">
              <span className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-logik-extended-bold uppercase text-[15px] lg:text-[22px] leading-snug" style={{ color: e.state === 'now' ? 'var(--ink-title)' : 'var(--ink-heading)' }}>{e.title}</span>
                {e.state === 'now' && <span className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--mark)' }}>{t('stage.now')}</span>}
              </span>
              {e.detail && <span className="block mt-0.5 text-[13px] lg:text-[15px]" style={{ color: 'var(--ink-muted)' }}>{e.detail}</span>}
              {e.parts.length > 0 && (
                <span className="mt-2 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 text-[13px] lg:text-[15px] tabular-nums">
                  {e.parts.map((p) => <React.Fragment key={p.label}><span style={{ color: 'var(--ink)' }}>{p.label}</span><span style={{ color: 'var(--ink-muted)' }}>{p.when}</span></React.Fragment>)}
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      </div>
    </div>
  );
}
