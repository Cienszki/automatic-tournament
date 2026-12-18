'use client';

// Terminarz, laid out as the live site: the rounds (or days) as large chips centred under the
// header, the playoffs after them, with big arrows right beside; the chips are the heading, the
// chosen round's dates under them, then its matches: that is the phone's. On a computer a round is
// a poster (SchedulePoster.tsx). The current round is open by default.

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import React, { useRef } from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { PlaceLink } from '../../_shared/nav';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import type { Unit } from '../../_shared/season/season';
import { t as shared } from '../../_shared/text';
import { unitIndexOf } from './navigation';
import { useCentered } from './Rows';
import { datesOf, SchedulePoster } from './SchedulePoster';

function Arrow({ to, side, label }: { to: Unit | undefined; side: 'left' | 'right'; label: string }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  const cls = 'v9-round-arrow shrink-0 w-12 h-12 rounded-full inline-flex items-center justify-center';
  if (!to) return <span className={cn(cls, 'opacity-25')} aria-hidden><Icon className="w-6 h-6" /></span>;
  return <PlaceLink to={to.place} replace aria-label={`${label}: ${to.label}`} title={to.label} className={cls}><Icon className="w-6 h-6" aria-hidden /></PlaceLink>;
}

function Chips({ at }: { at: number }) {
  const season = useSeason();
  const t = useTranslations('v9');
  const strip = useRef<HTMLDivElement>(null);
  const units = season.units;
  useCentered(strip, String(at));
  const groups: { name: string; items: { u: Unit; i: number }[] }[] = [];
  units.forEach((u, i) => { const last = groups.at(-1); if (last?.name === u.group) last.items.push({ u, i }); else groups.push({ name: u.group, items: [{ u, i }] }); });
  const chosen = units[at];
  const dates = chosen && season.format !== 'mmr-limited' ? datesOf(season, chosen) : null;
  return (
    <div className="v9-rounds">
      <nav aria-label={shared('places.schedule')} className="flex items-center justify-center gap-2 sm:gap-3">
        <Arrow to={units[at - 1]} side="left" label={t('schedule.earlier')} />
        <div ref={strip} className="v9-strip min-w-0 overflow-x-auto nav-noscroll">
          <div className="flex items-end gap-5 sm:gap-7 w-max mx-auto px-2">
            {groups.map((g) => (
              <div key={g.name + g.items[0].i} className="shrink-0">
                <div className="text-[11px] uppercase tracking-[0.16em] mb-1.5 text-center whitespace-nowrap" style={{ color: 'var(--ink-muted)' }}>{g.name}</div>
                <div className="flex gap-1.5">
                  {g.items.map(({ u, i }) => {
                    const live = u.matches.some((m) => m.status === 'live');
                    const done = u.matches.length > 0 && u.matches.every((m) => m.status === 'done' || m.status === 'bye');
                    return (
                      <PlaceLink key={u.key} to={u.place} replace title={u.label} aria-current={i === at ? 'page' : undefined}
                        className={cn('v9-round relative shrink-0 inline-flex flex-col items-center justify-center min-w-[52px] h-[52px] px-3 rounded-md outline-none', done && 'v9-round-done')}>
                        {u.shortSub && <span className="text-[10.5px] leading-none mb-1 uppercase tracking-[0.06em]">{u.shortSub}</span>}
                        <span className="font-logik-extended-bold tabular-nums leading-none text-[16px]">{u.short}</span>
                        {live && <span aria-hidden className="nav-live-dot absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--live)' }} />}
                      </PlaceLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        <Arrow to={units[at + 1]} side="right" label={t('schedule.later')} />
      </nav>
      {chosen && (
        <h1 data-screen-title tabIndex={-1} className="mt-3 text-center text-[14px] tabular-nums first-letter:uppercase outline-none" style={{ color: 'var(--ink-muted)' }}>
          <span className="sr-only">{chosen.label}{dates ? ', ' : ''}</span>{dates}
        </h1>
      )}
    </div>
  );
}

/** Terminarz: the poster on a computer, the chips and the matches on a phone. */
export function SchedulePage({ unit }: { unit?: string }) {
  const season = useSeason();
  const at = unitIndexOf(season, { kind: 'schedule', unit });
  if (at >= 0 && season.units.length > 0) {
    return (
      <>
        <div className="max-lg:hidden"><SchedulePoster at={at} /></div>
        <div className="lg:hidden"><Rounds unit={unit} /></div>
      </>
    );
  }
  return <Rounds unit={unit} />;
}

/** The rounds as chips, the chosen round's matches under them. */
function Rounds({ unit }: { unit?: string }) {
  const season = useSeason();
  const at = unitIndexOf(season, { kind: 'schedule', unit });
  // The chips follow the window (and its zoom on a large one); the matches are the shared screen, in its own pane.
  return (
    <div>
      {season.units.length > 0 && at >= 0 && <div className="v9-zoom v9-gutter pt-6 pb-2"><Chips at={at} /></div>}
      <div className="v9-schedule">
        <ScheduleScreen unit={unit} title={false} live={false} strip={false} heading={false} column={560} />
      </div>
    </div>
  );
}
