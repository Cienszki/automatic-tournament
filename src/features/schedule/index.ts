// schedule: a tournament's matches as visitors see them, in the shape of its format, and the details
// of one match (the dialog). Owns the schedule page's content and view and the reads behind them.
// Does not own scheduling or results (WP-13, WP-14, WP-18) or the home page's schedule section, which
// is still the old one (src/components/schedule, WP-10).
// Entry points: matchPlace (where a match is on the site), matchSlugs (its address, given once),
// buildSchedule, buildMatchDetail, opensWithBoldText (pure); the server reads getSchedule and
// getMatchDetail are in queries.ts. The view (React) is in view.ts, so that scripts can use this file.

export { buildSchedule, type Card, type Schedule, type ScheduleFormat, type ScheduleRows } from './domain/schedule';
export { buildMatchDetail, type MatchDetail } from './domain/match-detail';
export { opensWithBoldText } from './domain/select';
export { matchSlugs, type SluggedMatch, type SlugContext } from './domain/match-slugs';
export { matchPlace } from './domain/match-place';
