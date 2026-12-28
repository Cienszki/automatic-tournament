'use client';

// Terminarz. The rounds (or the calendar's columns), with the playoffs after them, are the folder tabs
// the frame draws above the page on a computer and on a phone alike (Selectors.tsx, PageTabs). A step
// is a poster (SchedulePoster.tsx) on both, the phone's adapted to its width (WP-82). Before the draw
// there are no steps: the season's calendar stands there instead (ScheduleCalendar.tsx).

import React from 'react';
import { useSeason } from '../../_shared/context';
import { NotFoundScreen } from '../../_shared/screens/NotFoundScreen';
import { unitIndexOf } from './navigation';
import { ScheduleCalendar } from './ScheduleCalendar';
import { SchedulePoster } from './SchedulePoster';
import { MyNextLine } from './scheduleParts';
import { ScheduleWeek } from './ScheduleWeek';

/** Terminarz: the poster of the chosen step, or the season's calendar before the draw. */
export function SchedulePage({ unit }: { unit?: string }) {
  const season = useSeason();
  const at = unitIndexOf(season, { kind: 'schedule', unit });
  if (!season.units.length) return <ScheduleCalendar />;
  if (at < 0) return <NotFoundScreen />;
  const shown = season.units[at];
  return (
    <div className="v9-fill flex flex-col">
      <MyNextLine shown={shown.matches} />
      {season.format === 'mmr-limited' ? <div key={shown.key} className="v9-sched flex-1 pb-4 flex flex-col"><ScheduleWeek unit={shown} /></div> : <SchedulePoster at={at} />}
    </div>
  );
}
