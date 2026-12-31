// start: the front page of a tournament's site (NAVIGATION.md section 15): the organizer's first screen, the
// moment, the stages, the results of the day, and the short ways into the rest of the site.
// Owns what the page says and in which phase. Every fact on it is another feature's: the matches are the
// schedule's, the tables the tables', the teams and their numbers the teams' and the statistics'.
// Does not own signing up (WP-17), nor Pick'em, Fantasy and the cards themselves (WP-16).
// Entry points: buildStart (the page, on the server), memberTeam (a member's part, asked for once the
// browser knows whose team it is); the reads are in queries.ts, the components in view.ts.

export { winnerPicks, type Prediction, type WinnerPicks } from './domain/games';
export type { LineWords } from './domain/lines';
export { memberTeam, type MemberTeam } from './domain/member';
export { buildStart, phaseOf, type PrizeLine, type StartPage } from './domain/page';
