// A step as a poster that fills the window: a Swiss or playoff round as centred pairs, and the days
// of a page one under another where the captains set the times. The rows share the window's height
// (schedule.css), growing when the step holds few matches; they are never smaller than they read.

import type { CSSProperties } from 'react';
import type { Step } from '../../domain/steps';
import type { ScheduleView } from '../../domain/view';
import { longDay } from '../../domain/words';
import { PosterLine } from './PosterLine';
import { DayRule } from './visitor';

export function RoundPoster({ view, step }: { view: ScheduleView; step: Step }) {
  return (
    <div className="poster" style={{ '--n': step.matches.length || 1 } as CSSProperties}>
      <div className="poster-in">{step.matches.map((m) => <PosterLine key={m.id} view={view} m={m} day />)}</div>
    </div>
  );
}

export function DaysPoster({ view, step }: { view: ScheduleView; step: Step }) {
  const { season } = view;
  const days = step.days ?? [];
  return (
    <div className="poster poster-days" style={{ '--n': step.matches.length || 1, '--days': days.length } as CSSProperties}>
      <div className="poster-in">
        {days.map((d) => (
          <section key={d.key}>
            <DayRule day={d.key} timeZone={season.timeZone} words={longDay(d.at, season)} opens={step.key === view.opening?.key} />
            {d.matches.map((m) => <PosterLine key={m.id} view={view} m={m} time={m.scoreA !== null} lit={!view.anyLive && view.next.has(m.id)} />)}
          </section>
        ))}
      </div>
    </div>
  );
}
