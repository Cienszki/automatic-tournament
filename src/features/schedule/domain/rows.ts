// What the schedule's query reads, as plain JSON (it is cached): the tournament's matches with
// their teams, groups and stages, and what hangs on a match in the list: casters, a proposed new
// time, stand-ins. Times are ISO strings.

export type ScheduleFormat = 'league' | 'mmr-limited' | 'swiss';
export type StageKind = 'round_robin' | 'swiss' | 'bracket';
export type MatchKind = 'regular' | 'tiebreak' | 'rematch' | 'showmatch' | 'other';

export interface MatchRow {
  id: string;
  slug: string | null;
  stageId: string;
  groupId: string | null;
  round: number;
  matchday: number | null;
  kind: MatchKind;
  replacesMatchId: string | null;
  teamAId: string | null;
  teamBId: string | null;
  bestOf: number;
  status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void';
  scheduleState: 'unscheduled' | 'proposed' | 'confirmed';
  scheduledAt: string | null;
  deadlineAt: string | null;
  completedAt: string | null;
  /** When its first game started; null without games. */
  firstGameAt: string | null;
  scoreA: number | null;
  scoreB: number | null;
  winnerTeamId: string | null;
  forfeitTeamId: string | null;
  bracketSide: string | null;
  bracketPosition: number | null;
  code: string | null;
  nextWinnerMatchId: string | null;
  nextWinnerSlot: 'a' | 'b' | null;
  nextLoserMatchId: string | null;
  nextLoserSlot: 'a' | 'b' | null;
}

export interface TeamRow {
  id: string;
  /** Its name in addresses (`teamSlugs`). */
  slug: string;
  name: string;
  tag: string | null;
  logoUrl: string | null;
  status: 'pending' | 'verified' | 'rejected' | 'warning' | 'banned' | 'eliminated';
}
export interface GroupRow { id: string; name: string; tier: number | null; color: string | null; position: number; medalUrl: string | null }
export interface StageRow {
  id: string;
  kind: StageKind;
  name: string;
  position: number;
  bestOf: number;
  /** The rounds the organizer planned for a Swiss, when they did. */
  plannedRounds: number | null;
  /** The names the organizer gave to a bracket's rounds, by the round's key (`semifinal`). */
  roundNames: Record<string, string>;
}
/** `name` null: the caster has set no nickname. */
export interface CasterRow { matchId: string; name: string | null; streamUrl: string | null; isMain: boolean }
/** A new time a captain proposed and nobody has answered; `originalAt` null: the first time proposed. */
export interface ProposalRow { matchId: string; /** The team that asks. */ teamId: string; originalAt: string | null; proposedAt: string }
export interface StandinRow { matchId: string; teamId: string; nickname: string }

export interface ScheduleRows {
  matches: readonly MatchRow[];
  teams: readonly TeamRow[];
  groups: readonly GroupRow[];
  stages: readonly StageRow[];
  casters: readonly CasterRow[];
  proposals: readonly ProposalRow[];
  standins: readonly StandinRow[];
}
