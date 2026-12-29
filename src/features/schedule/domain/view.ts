// What every part of Terminarz and of the match window is drawn from: the season, its steps, and the
// answers all of them ask for, computed once for a page. Pure.

import type { Theme } from '@/platform/db/schema/json';
import type { ScheduleRows } from './rows';
import { buildSeason, type Season, type SeasonMatch, type SeasonOptions } from './season';
import { nextOfTeams } from './next-of-teams';
import { buildSteps, nextMatches, openingStep, type Step } from './steps';

export interface ViewOptions extends SeasonOptions {
  /** The tournament's own address (`tournamentHref`). */
  base: string;
  name: string;
  theme: Theme;
  /** The tournament's own stream, watched when a match has no caster with one. */
  streamUrl: string | null;
}

export interface ScheduleView extends Pick<ViewOptions, 'base' | 'name' | 'theme' | 'streamUrl'> {
  season: Season;
  steps: Step[];
  /** The step Terminarz opens on; null before the draw. */
  opening: Step | null;
  /** The next match (and those that start with it), marked only where no round names it. */
  next: ReadonlySet<string>;
  /** Each team's next match with a time. */
  nextOf: ReadonlyMap<string, SeasonMatch>;
  anyLive: boolean;
}

export function buildView(rows: ScheduleRows, options: ViewOptions): ScheduleView {
  const { base, name, theme, streamUrl } = options;
  const season = buildSeason(rows, options);
  const steps = buildSteps(season);
  return {
    base, name, theme, streamUrl, season, steps, opening: openingStep(season, steps), next: new Set(nextMatches(season).map((m) => m.id)), nextOf: nextOfTeams(season),
    anyLive: season.matches.some((m) => m.status === 'live'),
  };
}
