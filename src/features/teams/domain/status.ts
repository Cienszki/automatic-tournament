// What a team's status means for the lists. Small and pure: the browser uses it too.

export type TeamStatus = 'pending' | 'verified' | 'rejected' | 'warning' | 'banned' | 'eliminated';

/** A rejected team takes no part: it stands in no list, takes no place and counts in none. Only its own page is left. */
export const takesPart = (team: { status: TeamStatus | null } | undefined): boolean => team?.status !== 'rejected';
