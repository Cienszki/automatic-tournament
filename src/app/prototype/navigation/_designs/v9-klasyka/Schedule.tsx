'use client';

// Terminarz. The rounds (or days), with the playoffs after them, are the folder tabs the frame draws
// above the page on a computer and on a phone alike (Selectors.tsx, PageTabs; WP-80 replaced the
// phone's chips and arrows). On a computer a round is a poster (SchedulePoster.tsx); on a phone the
// chosen round's dates, then its matches. The current round is open by default.

import React from 'react';
import { cn } from '@/lib/utils';
import { useSeason } from '../../_shared/context';
import { ScheduleScreen } from '../../_shared/screens/ScheduleScreen';
import { unitIndexOf } from './navigation';
import { datesOf, SchedulePoster } from './SchedulePoster';

/** On a phone, the chosen step's name (for the screen reader) and its dates under the folder tabs. */
function Dates({ at }: { at: number }) {
  const season = useSeason();
  const chosen = season.units[at];
  if (!chosen) return null;
  const dates = season.format !== 'mmr-limited' ? datesOf(season, chosen) : null;
  return (
    <h1 data-screen-title tabIndex={-1} className={cn('text-center text-[13px] tabular-nums first-letter:uppercase outline-none', dates ? 'pt-3' : 'sr-only')} style={{ color: 'var(--ink-muted)' }}>
      <span className="sr-only">{chosen.label}{dates ? ', ' : ''}</span>{dates}
    </h1>
  );
}

/** Terminarz: the poster on a computer, the dates and the matches on a phone. */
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

/** The chosen round's dates and matches (the rounds are the frame's folder tabs). */
function Rounds({ unit }: { unit?: string }) {
  const season = useSeason();
  const at = unitIndexOf(season, { kind: 'schedule', unit });
  // The steps are the frame's folder tabs above the page; the matches are the shared screen, in its own pane.
  return (
    <div>
      {season.units.length > 0 && at >= 0 && <div className="v9-gutter"><Dates at={at} /></div>}
      <div className="v9-schedule">
        <ScheduleScreen unit={unit} title={false} live={false} strip={false} heading={false} column={560} />
      </div>
    </div>
  );
}
