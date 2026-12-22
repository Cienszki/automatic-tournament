// Groups with an MMR cap, then a four-team single-elimination playoff (semifinals bo3, final bo5).
// Two shapes share this file:
//   - seed-grupy: two groups of four, three rounds on fixed evenings;
//   - seed-mmr: the shape of Wiosenna, two groups of six, five rounds that captains schedule
//     themselves within a week each (a deadline per match, matches on any evening), so the
//     schedule is read by match days.
// The group places go to the bracket through the stage's advancement rules, the way WP-34 will
// fill brackets.

import type { Advancement } from '../../../src/platform/db/schema/json/formats';
import type { MatchRow, TournamentRow } from '../builders';
import { defaultSettings, defaultTheme } from '../defaults';
import { TournamentDraft, type DraftContext } from '../draft';
import { roundRobin, singleElimination } from '../formats';
import { beforeDraw, firstRoundFor, statusFor, type Phase } from './phase';

const GROUPS = ['A', 'B'] as const;
const DAY = 24 * 3_600_000;

interface Shape {
  id: string;
  name: string;
  shortName: string;
  accent: string;
  groupSize: number;
  mmrCap: number;
  /** Captains pick the time within the round's week; otherwise fixed evenings. */
  captains: boolean;
}

const GRUPY: Shape = { id: 'seed-grupy', name: 'Puchar grupowy', shortName: 'Puchar', accent: '#3ddc97', groupSize: 4, mmrCap: 20000, captains: false };
const MMR: Shape = { id: 'seed-mmr', name: 'Puchar MMR', shortName: 'MMR', accent: '#ff6fa8', groupSize: 6, mmrCap: 22000, captains: true };

/** A1 and B1 meet the other group's second; the rest are out. */
function advancement(groupSize: number): Advancement {
  const out: Advancement = [
    { from: { group: 'A', place: 1 }, to: { stage: 'playoffs', code: 'R1M1', side: 'a' } },
    { from: { group: 'B', place: 2 }, to: { stage: 'playoffs', code: 'R1M1', side: 'b' } },
    { from: { group: 'B', place: 1 }, to: { stage: 'playoffs', code: 'R1M2', side: 'a' } },
    { from: { group: 'A', place: 2 }, to: { stage: 'playoffs', code: 'R1M2', side: 'b' } },
  ];
  for (const group of GROUPS) for (let place = 3; place <= groupSize; place++) out.push({ from: { group, place }, to: 'eliminated' });
  return out;
}

export const buildGroupsPlayoffs = (ctx: DraftContext, phase: Phase, names: readonly string[]) => build(GRUPY, ctx, phase, names);
export const buildMmrLimited = (ctx: DraftContext, phase: Phase, names: readonly string[]) => build(MMR, ctx, phase, names);

function build(shape: Shape, ctx: DraftContext, phase: Phase, teamNames: readonly string[]): TournamentDraft {
  const rounds = shape.groupSize - 1;
  const groupRoundsPlayed = beforeDraw(phase) ? 0 : phase === 'mid-season' || phase === 'matchday' ? rounds - 1 : rounds;
  const bracketRoundsPlayed = phase === 'playoffs' ? 1 : phase === 'finished' ? 2 : 0;
  const d = new TournamentDraft(ctx, {
    id: shape.id, name: shape.name, shortName: shape.shortName, formatPreset: 'mmr-limited', status: statusFor(phase),
    theme: defaultTheme(shape.accent) as TournamentRow['theme'],
    settings: {
      ...defaultSettings({ registrationOpen: phase === 'registration', mmrCap: shape.mmrCap }),
      ...(shape.captains ? { scheduling: { method: 'captain', rescheduleRangeDays: 3 } } : {}),
    } as TournamentRow['settings'],
  });
  const groupsStage = d.stage({
    id: 'groups', kind: 'round_robin', name: 'Faza grupowa', defaultBestOf: 2, settings: { legs: 1 },
    status: beforeDraw(phase) ? 'planned' : groupRoundsPlayed === rounds ? 'complete' : 'active',
    advancement: advancement(shape.groupSize),
  });
  const playoffs = d.stage({
    id: 'playoffs', kind: 'bracket', name: 'Playoffy', defaultBestOf: 3,
    status: phase === 'finished' ? 'complete' : phase === 'playoffs' ? 'active' : 'planned',
    settings: { type: 'single', teams: 4, thirdPlaceMatch: false, bestOf: { default: 3, final: 5 }, visible: true },
  });
  const first = firstRoundFor(ctx.now, groupRoundsPlayed + bracketRoundsPlayed);
  const today: MatchRow[] = [];
  GROUPS.forEach((name, i) => {
    const groupId = d.group({ id: name, stageId: groupsStage, name: `Grupa ${name}`, settings: { highlights: [{ color: shape.accent, count: 2, from: 'top' }] } });
    const size = shape.groupSize;
    const teams = d.teams(teamNames.slice(i * size, i * size + size), {
      mmr: [1500, 4500], status: (_, j) => (phase === 'registration' && j === size - 1 ? 'pending' : 'verified'),
    });
    // Registration keeps the seed's old shape (teams already in their groups); the draw has none.
    if (phase !== 'draw') d.join(groupId, teams);
    if (beforeDraw(phase)) return;
    roundRobin(teams).forEach((pairs, r) => pairs.forEach(([a, b], k) => {
      const week = d.roundTime(first, r + 1, 0);
      const match = d.match({
        id: `${name}-r${r + 1}-m${k + 1}`, stageId: groupsStage, groupId, round: r + 1, bestOf: 2, teamAId: a, teamBId: b,
        ...(shape.captains
          // Any evening of the round's week, at 18:00 to 21:00 UTC, before the deadline at its end.
          ? { schedulingMethod: 'captain' as const, scheduledAt: new Date(week.getTime() + ((k * 2 + i) % 4) * DAY + (((k + i) % 4) - 1) * 3_600_000), deadlineAt: new Date(week.getTime() + 6 * DAY + 4 * 3_600_000) }
          : { scheduledAt: d.roundTime(first, r + 1, k) }),
      });
      if (r < groupRoundsPlayed) d.play(match);
      else if (phase === 'matchday' && r === groupRoundsPlayed) today.push(match);
    }));
  });
  d.matchday(today);
  if (groupRoundsPlayed < rounds) return d;

  const [a1, a2] = d.table('A');
  const [b1, b2] = d.table('B');
  const bracket = singleElimination([a1, b1, a2, b2]).map((m) => d.match({
    id: m.id, stageId: playoffs, round: m.round, bestOf: m.id === 'F' ? 5 : 3, teamAId: m.a, teamBId: m.b,
    bracketSide: m.side, bracketPosition: m.position, code: m.id,
    nextWinnerMatchId: m.next?.id, nextWinnerSlot: m.next?.slot,
    scheduledAt: d.roundTime(first, rounds + m.round, m.position - 1),
  }));
  // Created first, played after: a winner moves into a match that must already exist.
  bracket.filter((m) => m.round <= bracketRoundsPlayed).forEach((m) => d.play(m));
  d.world.teams.filter((t) => ![a1, a2, b1, b2].includes(t.id)).forEach((t) => { t.status = 'eliminated'; });
  return d;
}
