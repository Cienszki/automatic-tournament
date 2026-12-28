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
import { ScheduleWeek } from './ScheduleWeek';

/** Terminarz: the poster of the chosen step, or the season's calendar before the draw. */
export function SchedulePage({ unit }: { unit?: string }) {
  const season = useSeason();
  const at = unitIndexOf(season, { kind: 'schedule', unit });
  if (!season.units.length) return <ScheduleCalendar />;
  if (at < 0) return <NotFoundScreen />;
  if (season.format === 'mmr-limited') return <div className="v9-sched v9-fill pb-4 flex flex-col"><ScheduleWeek key={season.units[at].key} unit={season.units[at]} /></div>;
  return <SchedulePoster at={at} />;
}
