// schedule: a tournament's matches as visitors see them: Terminarz step by step in the shape of the
// tournament's format, and one match (its window). Owns both pages' content and the reads behind
// them, a match's address, and which match is live or next. Does not own scheduling or results
// (WP-13, WP-14, WP-18), nor the tables (WP-09d).
// Entry points: matchPlace (where a match is on the site), playedAt (the day a finished match stands on), matchSlugs (its address, given once),
// buildView (a season, its steps and what stands on them), stepAt, stepTabs (pure); the server
// reads are in queries.ts. The components (React) are in view.ts, so that scripts can use this file.

export type { ScheduleRows } from './domain/rows';
export { buildSeason, isWalkover, matchAt, neighbours, recordBefore, type Season, type SeasonMatch } from './domain/season';
export { buildSteps, isDated, matchesAhead, openingStep, stepAt, stepOf, type Step } from './domain/steps';
export { stepTabs, type StepTab } from './domain/step-tabs';
export { seasonCalendar } from './domain/calendar';
export { buildView, type ScheduleView } from './domain/view';
export { dayWords, kindWords, matchContext, matchTitle, momentWords, sideWords, stepName, timeWords, untilWords, weekday, type Words } from './domain/words';
export { matchSlugs, type SluggedMatch, type SlugContext } from './domain/match-slugs';
export { groupAt } from './domain/group-slugs';
export { playedAt, type PlayedMatch } from './domain/played-at';
export { matchPlace } from './domain/match-place';
export { comingOf, liveOf } from './domain/live';
export { scheduleToFind } from './domain/find';
export { buildMatchDetail, type MatchDetail } from './domain/match-detail';
export { buildMatchWindow, comesFromTables, type MatchWindow } from './domain/match-window';
