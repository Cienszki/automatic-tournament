// The rows of one tournament that a moment copy is made of: every tournament table whose rows
// belong to the tournament alone. They are read from the source, cut at the moment (cut.ts),
// shifted in time (shift.ts), given the copy's id (copy.ts) and written back.
//
// Left out on purpose:
//   - captain_change_codes and domains: their codes and hostnames are unique across all
//     tournaments, so a copy could not hold them;
//   - the card game's tables: collections, duels and rewards are the viewers' own, per account;
//   - jobs, inbox, audit log, bot sessions: the platform's work, not the tournament's story.

import * as s from '../../src/platform/db/schema';

export const TABLES = {
  tournamentMembers: s.tournamentMembers,
  stages: s.stages,
  groups: s.groups,
  teams: s.teams,
  groupTeams: s.groupTeams,
  teamMembers: s.teamMembers,
  standinRegistrations: s.standinRegistrations,
  matches: s.matches,
  games: s.games,
  performances: s.performances,
  matchCasters: s.matchCasters,
  matchCoaches: s.matchCoaches,
  standinRequests: s.standinRequests,
  rescheduleRequests: s.rescheduleRequests,
  ignoredDotaMatches: s.ignoredDotaMatches,
  announcements: s.announcements,
  ruleSections: s.ruleSections,
  ruleParagraphs: s.ruleParagraphs,
  prizes: s.prizes,
  scrimSlots: s.scrimSlots,
  fantasyRounds: s.fantasyRounds,
  fantasyLineups: s.fantasyLineups,
  pickemPicks: s.pickemPicks,
} as const;

export type TableKey = keyof typeof TABLES;
/** The tables in an order that satisfies their foreign keys when written one after another. */
export const TABLE_ORDER = Object.keys(TABLES) as TableKey[];

export type TournamentRow = typeof s.tournaments.$inferSelect;
export type Rows<K extends TableKey> = (typeof TABLES)[K]['$inferSelect'];
export type MatchRow = Rows<'matches'>;
export type GameRow = Rows<'games'>;
export type TeamRow = Rows<'teams'>;
export type StageRow = Rows<'stages'>;

export type TournamentRows = { tournament: TournamentRow } & { [K in TableKey]: Rows<K>[] };

/** SQL names of the tables, for checks that read rows as text. */
export const SQL_NAMES: Record<TableKey | 'tournaments', string> = {
  tournaments: 'tournaments', tournamentMembers: 'tournament_members', stages: 'stages', groups: 'groups', teams: 'teams',
  groupTeams: 'group_teams', teamMembers: 'team_members', standinRegistrations: 'standin_registrations', matches: 'matches',
  games: 'games', performances: 'performances', matchCasters: 'match_casters', matchCoaches: 'match_coaches',
  standinRequests: 'standin_requests', rescheduleRequests: 'reschedule_requests', ignoredDotaMatches: 'ignored_dota_matches',
  announcements: 'announcements', ruleSections: 'rule_sections', ruleParagraphs: 'rule_paragraphs', prizes: 'prizes',
  scrimSlots: 'scrim_slots', fantasyRounds: 'fantasy_rounds', fantasyLineups: 'fantasy_lineups', pickemPicks: 'pickem_picks',
};

export function emptyRows(tournament: TournamentRow): TournamentRows {
  const out = { tournament } as TournamentRows;
  for (const key of TABLE_ORDER) (out[key] as unknown[]) = [];
  return out;
}
