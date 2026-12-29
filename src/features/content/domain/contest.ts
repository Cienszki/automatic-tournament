// What the prizes read of a tournament's competition: its stages, groups and matches, as plain data.

import type { GroupStandings } from '@/features/stats';

export interface ContestStage {
  id: string;
  position: number;
  kind: 'round_robin' | 'swiss' | 'bracket';
  status: 'planned' | 'active' | 'complete';
  /** The LAN qualifier's decisions (`stages.state.lanQualifier`); null for any other stage. */
  lan: { groupA: string[]; advanced: string[] | null } | null;
}

export interface ContestGroup { id: string; stageId: string; position: number; tier: number | null; teamIds: string[] }

export interface ContestMatch {
  id: string;
  stageId: string;
  groupId: string | null;
  round: number;
  kind: 'regular' | 'tiebreak' | 'rematch' | 'showmatch' | 'other';
  /** The match a rematch was played instead of. */
  replacesMatchId: string | null;
  teamAId: string | null;
  teamBId: string | null;
  status: 'scheduled' | 'live' | 'completed' | 'bye' | 'void';
  scoreA: number | null;
  scoreB: number | null;
  winnerTeamId: string | null;
  bracketSide: string | null;
  code: string | null;
  nextWinnerMatchId: string | null;
  nextLoserMatchId: string | null;
}

export interface Contest {
  /** `tournaments.status` is `completed` or `archived`. */
  finished: boolean;
  stages: ContestStage[];
  groups: ContestGroup[];
  matches: ContestMatch[];
  /** The table of every group, computed by the formats feature. */
  tables: GroupStandings[];
}

/** The stage that ends the tournament. */
export const lastStage = (c: Contest): ContestStage | null =>
  c.stages.reduce<ContestStage | null>((last, s) => (!last || s.position > last.position ? s : last), null);
