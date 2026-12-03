// Which cache tags a change to a tournament makes stale: the one place that knows. A command names
// the kind of change it made and returns these tags; it never picks tags itself.
//
//   return { invalidate: tagsForChange(tournamentId, 'results'), ... };
//
// Two groups (rules settled in WP-06 and WP-15):
//   - Changes to what every page and query of the tournament reads, `core` data that most queries
//     read without carrying its tag: the status (unpublishing to a draft above all, which must take
//     every public copy down), the format, the stages and groups, the theme, the slug, an import.
//     They invalidate the whole tournament, `tags.tournament(id)`, which every query of it carries.
//     Invalidating only `core` would leave, for example, a draft's stats dataset public.
//   - Changes to one kind of data invalidate that kind, and the kinds computed from it: a result
//     changes standings, the bracket, the stats and the fantasy points as well as the match.

import { tags, type TagKind } from './tags';

/** What each kind of change makes stale: the whole tournament, or these kinds of its data. */
const CHANGE_TAGS = {
  status: 'tournament',
  format: 'tournament',
  stages: 'tournament',
  theme: 'tournament',
  settings: 'tournament',
  import: 'tournament',
  everything: 'tournament',
  results: ['matches', 'standings', 'bracket', 'stats', 'fantasy'],
  schedule: ['matches'],
  // Names, logos, rosters: every query that shows a team carries `teams` (the stats dataset does).
  teams: ['teams'],
  // A player's nickname or picture: shown in rosters and in the stats. The job that refreshes a
  // player's profile calls this for every tournament the player is in.
  players: ['teams', 'stats'],
  // A user's public profile (nickname, picture, stream) belongs to no tournament, but a match's dialog
  // shows its casters by it: the command that saves a profile (WP-38) must call `schedule` for every
  // tournament the user casts in. Until it does, the match's details are refreshed once a day.
  // A corrected performance: the stats and the fantasy points computed from it.
  stats: ['stats', 'fantasy'],
  content: ['content'],
  fantasy: ['fantasy'],
} as const satisfies Record<string, 'tournament' | readonly TagKind[]>;

export type TournamentChange = keyof typeof CHANGE_TAGS;
export const TOURNAMENT_CHANGES = Object.keys(CHANGE_TAGS) as TournamentChange[];

export function isTournamentChange(value: string): value is TournamentChange {
  return Object.prototype.hasOwnProperty.call(CHANGE_TAGS, value);
}

/** Whether this change makes every cached query of the tournament stale. */
export const invalidatesWholeTournament = (change: TournamentChange): boolean => CHANGE_TAGS[change] === 'tournament';

/** The tags to invalidate after these changes to one tournament, each tag once. */
export function tagsForChange(tournamentId: string, ...changes: TournamentChange[]): string[] {
  if (changes.length === 0) throw new Error('tagsForChange: name at least one change');
  if (changes.some(invalidatesWholeTournament)) return [tags.tournament(tournamentId)];
  const out = new Set<string>();
  for (const change of changes) {
    const kinds: 'tournament' | readonly TagKind[] = CHANGE_TAGS[change];
    if (kinds !== 'tournament') for (const kind of kinds) out.add(tags[kind](tournamentId));
  }
  return [...out];
}

/**
 * The tags after a tournament's slug changed, or it was created or deleted: the whole tournament,
 * and each slug whose lookup now answers differently.
 */
export function tagsForSlugChange(tournamentId: string, ...slugs: string[]): string[] {
  return [tags.tournament(tournamentId), ...slugs.map((slug) => tags.slug(slug))];
}
