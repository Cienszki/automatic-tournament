// The navigation prototype's names for the LAN qualifier's model, which lives in
// src/features/formats/domain/lan-qualifier. Only the prototype imports this file; it goes with it.

import { buildQualifier, type Qualifier, type QualifierDecisions, type QualifierMatch, type QualifierPlace, type QualifierResult, type QualifierState } from '@/features/formats';

export interface FPTeam { id: string; name: string; logoUrl?: string; seed: number; seedMmr?: number }
/** `L`: the LAN's own matches, which the old site's preview simulated. */
export type FPMatch = Omit<QualifierMatch, 'stage'> & { stage: QualifierMatch['stage'] | 'L' };
export interface FormatSim extends Omit<Qualifier, 'matches' | 'placements'> {
  matches: FPMatch[];
  placements: (QualifierPlace & { label: string })[];
  outcome: Record<string, { lan: boolean; round: number }>;
}

export const matchState = (m: FPMatch, _after: number): QualifierState => m.state;

export function realFormat(teams: FPTeam[], groupA: string[], real: QualifierResult[], decisions: QualifierDecisions): { sim: FormatSim; after: number } {
  const q = buildQualifier([...teams].sort((a, b) => a.seed - b.seed).map((t) => t.id), groupA, real, decisions);
  return {
    after: q.after,
    sim: { ...q, placements: q.placements.map((p) => ({ ...p, label: String(p.place) })), outcome: Object.fromEntries(q.placements.map((p) => [p.teamId, p])) },
  };
}
