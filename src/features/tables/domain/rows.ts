// What the tables' query reads beside the schedule's own rows, as plain JSON.

import type { Highlight } from '@/features/formats';

export type QualifierSlot = 'A' | 'B' | 'F' | 'P';

export interface TableStageRow {
  id: string;
  kind: 'round_robin' | 'swiss' | 'bracket';
  position: number;
  /** The stored ranking rules, parsed by the formats feature. */
  ranking: Record<string, unknown> | null;
  /** The LAN qualifier's own state; null for every other stage. */
  qualifier: {
    /** The seeded four the organizer chose; empty: the four best seeds. */
    groupA: string[];
    /** Who the organizer sent on from a tie at the Swiss cut; null: nothing decided by hand. */
    advanced: string[] | null;
    /** Which part of the qualifier each match belongs to. */
    pairings: { matchId: string; stage?: QualifierSlot; slot?: string | null }[];
  } | null;
}

export interface TablesRows {
  stages: readonly TableStageRow[];
  groups: readonly { id: string; stageId: string; name: string; position: number; highlights: Highlight[] }[];
  groupTeams: readonly { groupId: string; teamId: string; seed: number | null }[];
  /** The current players' MMR (no coach). */
  members: readonly { teamId: string; mmr: number | null }[];
  /** The MMR a team was seeded with, where one is stored. */
  seeds: readonly { teamId: string; mmr: number | null }[];
}
