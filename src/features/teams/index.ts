// teams: a tournament's teams and their rosters, as the public pages show them.
// Owns the team list (order, roster order, recent results) and the teams page's view, and answers
// whether a team belongs to a tournament. Places come from the formats feature's ranking (through
// stats), never from here. Does not own registration or roster changes (WP-17, WP-18) or a team's
// own view (the home page's teams section, WP-10).
// Entry points: buildTeamList, orderTeams, recentForm (pure), TeamsView; the server reads listTeams,
// getTeamList and isTeamOf are in queries.ts.

export { buildTeamList, orderTeams, type TeamListItem, type TeamListPlayer, type TeamStatus } from './domain/team-list';
export { recentForm, type FormMatch, type RecentResult } from './domain/recent-form';
export { TeamsView } from './components/TeamsView';
