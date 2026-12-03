// The public list of a tournament's teams: who plays, in which group and place, with which roster
// and recent results. Built from rows by pure functions so the rules are tested without a database.

import type { RecentResult } from './recent-form';

export type TeamStatus = 'pending' | 'verified' | 'rejected' | 'warning' | 'banned' | 'eliminated';
export type Position = 'carry' | 'mid' | 'offlane' | 'soft_support' | 'hard_support';
export type MemberKind = 'player' | 'substitute' | 'coach';

export interface TeamListPlayer {
  nickname: string;
  position: Position | null;
}

export interface TeamListGroup {
  name: string;
  tier: number | null;
  /** The team's place in the group's table; null until a match of the group counts. */
  place: number | null;
}

export interface TeamListItem {
  id: string;
  name: string;
  logoUrl: string | null;
  status: TeamStatus;
  /** The Discord name the captain gave at registration. */
  captainDiscord: string | null;
  /** The team's group in the earliest stage that has groups; null without one, or when it is the stage's only group. */
  group: TeamListGroup | null;
  /** The first five of the roster in role order; a coach is not listed. */
  players: TeamListPlayer[];
  /** Up to five latest results, the newest first. */
  form: RecentResult[];
}

export interface TeamRow { id: string; name: string; logoUrl: string | null; status: TeamStatus; captainDiscord: string | null }
export interface MemberRow { teamId: string; nickname: string; kind: MemberKind; position: Position | null }
export interface GroupRow { teamId: string; groupId: string; groupName: string; tier: number | null; stagePosition: number; groupPosition: number; onlyGroup: boolean }

export interface TeamListRows {
  teams: readonly TeamRow[];
  members: readonly MemberRow[];
  groups: readonly GroupRow[];
  /** Places by group id, then team id, of the groups that have a counted match. */
  places: ReadonlyMap<string, ReadonlyMap<string, number>>;
  form: ReadonlyMap<string, RecentResult[]>;
}

/** How many players a card names. */
export const LISTED_PLAYERS = 5;

const POSITION_ORDER: Record<Position, number> = { carry: 1, mid: 2, offlane: 3, soft_support: 4, hard_support: 5 };
const roleRank = (m: MemberRow) => (m.position ? POSITION_ORDER[m.position] : 9);
const byRole = (a: MemberRow, b: MemberRow) =>
  Number(a.kind === 'substitute') - Number(b.kind === 'substitute') || roleRank(a) - roleRank(b);

function firstGroups(groups: readonly GroupRow[]): Map<string, GroupRow> {
  const first = new Map<string, GroupRow>();
  for (const g of groups) {
    const seen = first.get(g.teamId);
    if (!seen || g.stagePosition < seen.stagePosition || (g.stagePosition === seen.stagePosition && g.groupPosition < seen.groupPosition)) {
      first.set(g.teamId, g);
    }
  }
  return first;
}

/**
 * Every team with what its card shows, whatever its status (a status that is not "verified" is
 * shown on the card). The Swiss BYE is no team here: the new platform has no row for it.
 */
export function buildTeamList({ teams, members, groups, places, form }: TeamListRows): TeamListItem[] {
  const groupOf = firstGroups(groups);
  const rosters = new Map<string, MemberRow[]>();
  for (const m of members) {
    if (m.kind === 'coach') continue;
    rosters.set(m.teamId, [...(rosters.get(m.teamId) ?? []), m]);
  }
  return teams.map((team) => {
    const found = groupOf.get(team.id);
    // A group every team is in (a Swiss field) says nothing about a team.
    const group = found && !found.onlyGroup ? found : undefined;
    return {
      ...team,
      captainDiscord: team.captainDiscord?.trim() || null,
      group: group ? { name: group.groupName, tier: group.tier, place: places.get(group.groupId)?.get(team.id) ?? null } : null,
      players: (rosters.get(team.id) ?? []).sort(byRole).slice(0, LISTED_PLAYERS).map(({ nickname, position }) => ({ nickname, position })),
      form: form.get(team.id) ?? [],
    };
  });
}

/**
 * The order of the page: by division tier when the groups are the divisions of a league, then by
 * name in the tournament's language. Groups of equal standing (any other format) do not order the
 * list. Teams in no division come last.
 */
export function orderTeams(teams: readonly TeamListItem[], { league, locale }: { league: boolean; locale: string }): TeamListItem[] {
  const collator = new Intl.Collator(locale);
  const tier = (t: TeamListItem) => (league ? t.group?.tier ?? 999 : 0);
  return [...teams].sort((a, b) => tier(a) - tier(b) || collator.compare(a.name, b.name));
}
