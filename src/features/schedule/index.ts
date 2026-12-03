// schedule: a tournament's matches as visitors see them, in the shape of its format, and the details
// of one match (the dialog). Owns the schedule page's content and view and the reads behind them.
// Does not own scheduling or results (WP-13, WP-14, WP-18) or the home page's schedule section, which
// is still the old one (src/components/schedule, WP-10).
// Entry points: buildSchedule, buildMatchDetail, opensWithBoldText (pure), ScheduleView; the server reads getSchedule and
// getMatchDetail are in queries.ts.

export { buildSchedule, type Card, type Schedule, type ScheduleFormat, type ScheduleRows } from './domain/schedule';
export { buildMatchDetail, type MatchDetail } from './domain/match-detail';
export { opensWithBoldText } from './domain/select';
export { ScheduleView } from './components/ScheduleView';
