// The LAN qualifier (PDL S2) as the pages draw it: the matches of the tournament as they were played,
// the paired ones without a score, and the rest of the rounds projected only to give the chart its
// whole shape (they are drawn without teams). The format itself is src/lib/lan-qualifier/engine.ts,
// which the old admin panel still pairs rounds with. Pure.

import {
  derive, mulberry32, PLACEMENT_ROUNDS, project, seedSim, type GslSlot, type LQConfig, type LQDecisions, type LQDerived, type LQMatch, type LQStage, type Rec,
} from '@/lib/lan-qualifier/engine';
import { certainInNextRound } from './next-round';

export type { LQDecisions as QualifierDecisions, LQMatch as QualifierResult, LQStage as QualifierStage, Rec as SeriesRecord } from '@/lib/lan-qualifier/engine';

/** `played`: over. `next`: paired, still to be played. `future`: not paired yet, only projected. */
export type QualifierState = 'played' | 'next' | 'future';

export interface QualifierMatch {
  id: string;
  stage: LQStage;
  /** Its place in the group of four: openers, winners', losers', the deciding one; `tb` settles a tie of the places. */
  slot?: LQMatch['slot'];
  /** 1-based over the whole qualifier; matches of one round are played at the same time. */
  round: number;
  a: string;
  /** null: a bye for `a`. */
  b: string | null;
  sa: number;
  sb: number;
  /** Records inside the stage before this match. */
  recA: Rec;
  recB: Rec;
  state: QualifierState;
  /** A match not paired yet: which of its two teams are already certain. */
  known?: [boolean, boolean];
}

/**
 * Whether every match of the Swiss part is over. Until then the teams level at its cut are only the
 * projection's guess; from then on they are the real ones, chosen among by the organizer.
 */
export const swissOver = (matches: readonly Pick<QualifierMatch, 'stage' | 'state'>[]): boolean => {
  const swiss = matches.filter((m) => m.stage === 'B');
  return swiss.length > 0 && swiss.every((m) => m.state === 'played');
};

/** `round`: the round after which this place is certain. */
export interface QualifierPlace { place: number; teamId: string; round: number; lan: boolean }

/** The teams level at the Swiss cut, of whom the organizer chose who goes on. */
export interface QualifierTie { teams: string[]; advanced: string[]; record: Rec; round: number; decided: boolean }

export interface Qualifier {
  groupA: string[];
  totalRounds: number;
  matches: QualifierMatch[];
  tiebreak: QualifierTie | null;
  placements: QualifierPlace[];
  /** Rounds that are completely played. */
  after: number;
}

/** The four seeded teams (the organizer's, else the four best seeds) and the rest, best seed first. */
function configOf(seedOrder: readonly string[], groupA: readonly string[]): LQConfig {
  const seed = Object.fromEntries(seedOrder.map((id, i) => [id, i + 1]));
  const four = groupA.length === 4 && groupA.every((id) => id in seed) ? [...groupA].sort((x, y) => seed[x] - seed[y]) : seedOrder.slice(0, 4);
  return { groupA: four, groupB: seedOrder.filter((id) => !four.includes(id)), seed, placementRounds: PLACEMENT_ROUNDS };
}

function placesOf(d: LQDerived, matches: readonly LQMatch[], last: number): QualifierPlace[] {
  const roundOf = (stage: 'A' | 'F', slot: GslSlot) => matches.find((m) => m.stage === stage && m.slot === slot)?.round ?? last;
  const lastOf = (id: string) => matches.filter((m) => m.a === id || m.b === id).reduce((mx, m) => Math.max(mx, m.round), 0);
  // Places 1 to 6 are settled by a match of the two groups of four; every other by the team's own last one.
  const rounds = [roundOf('A', 'w'), roundOf('A', 'd'), roundOf('F', 'w'), roundOf('F', 'd'), roundOf('F', 'd'), roundOf('F', 'l')];
  return d.placements.map((p, i) => ({ place: p.place, teamId: p.teamId!, lan: p.lan, round: rounds[i] ?? lastOf(p.teamId!) }));
}

/**
 * The qualifier at this moment. `seedOrder`: the teams, best seed first; `real`: the matches paired so
 * far. The projection has a fixed seed, so the chart does not change between two drawings, and a
 * projected pick at the Swiss cut is never shown as decided. Throws on a field it cannot pair.
 */
export function buildQualifier(seedOrder: readonly string[], groupA: readonly string[], real: LQMatch[], decisions: LQDecisions): Qualifier {
  const cfg = configOf(seedOrder, groupA);
  const sim = seedSim(cfg.seed, seedOrder.length, mulberry32(7));
  const pr = project(cfg, real, decisions, { play: (a, b) => sim.play(a, b), pick: sim.pick });
  const d = derive(cfg, pr.matches, pr.decisions);
  const known = certainInNextRound(cfg, real, decisions, pr);
  const totalRounds = pr.matches.reduce((mx, m) => Math.max(mx, m.round), 0);
  const matches = pr.matches.map(({ id, stage, slot, round, a, b, sa, sb }): QualifierMatch => ({
    id, stage, round, a, b, sa, sb, ...(slot ? { slot } : {}),
    recA: d.recBefore[id]?.[0] ?? [0, 0], recB: d.recBefore[id]?.[1] ?? [0, 0],
    state: pr.projected.has(id) ? 'future' : pr.shadowed.has(id) ? 'next' : 'played',
    ...(known.has(id) ? { known: known.get(id) } : {}),
  }));
  let after = 0;
  const round = (n: number) => matches.filter((m) => m.round === n);
  while (round(after + 1).length && round(after + 1).every((m) => m.state === 'played')) after++;
  const { tie } = d;
  return {
    groupA: cfg.groupA, totalRounds, matches, after,
    tiebreak: tie ? { teams: tie.teams, advanced: [d.b1!, d.b2!].filter((id) => tie.teams.includes(id)), record: tie.record, round: d.r, decided: !pr.pickProjected } : null,
    placements: placesOf(d, pr.matches, totalRounds),
  };
}

/**
 * Who each semifinal slot of the LAN waits for: the seeded four's first two and the qualifier final's
 * first two, crossed (1 with 4, 2 with 3), and the team itself once its place is certain.
 */
export function lanSeed(position: number, side: 'a' | 'b', qualifier: Qualifier | null): { place: number; teamId: string | null } {
  const place = position === 1 ? (side === 'a' ? 1 : 4) : side === 'a' ? 2 : 3;
  const sure = qualifier?.placements.find((p) => p.lan && p.place === place && p.round <= qualifier.after);
  return { place, teamId: sure?.teamId ?? null };
}
