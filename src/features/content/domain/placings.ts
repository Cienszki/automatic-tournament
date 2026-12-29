// The final order of a tournament, and who can still win it, for every format the platform runs:
// a bracket at the end, one table, or a league's divisions one under another. Where the data does
// not decide a place, no place is given.

import { derive, PLACEMENT_ROUNDS, scheduleOf, type LQConfig, type LQMatch } from '@/lib/lan-qualifier/engine';
import { bracketPlaces, eliminated, fieldOf, readBracket, teamsOf, tiersOf, type PlacedTier } from './bracket';
import { lastStage, type Contest, type ContestMatch, type ContestStage } from './contest';

const inStage = (c: Contest, stage: ContestStage) => c.matches.filter((m) => m.stageId === stage.id);
const groupsOf = (c: Contest, stage: ContestStage) =>
  c.groups.filter((g) => g.stageId === stage.id).sort((a, b) => (a.tier ?? 0) - (b.tier ?? 0) || a.position - b.position);

/** Groups that stand one under another (a league's divisions): every one has its own tier. */
function inOrder(groups: Contest['groups']): boolean {
  const tiers = groups.map((g) => g.tier);
  return groups.length === 1 || (tiers.every((t) => t !== null) && new Set(tiers).size === tiers.length);
}

/** The table of the last stage as final places; empty while it is played, or when its groups do not compare. */
function tablePlaces(c: Contest, stage: ContestStage): PlacedTier[] {
  const groups = groupsOf(c, stage);
  // The LAN qualifier sends its best teams to a bracket: its own places are not the tournament's.
  if ((stage.status !== 'complete' && !c.finished) || !groups.length || !inOrder(groups) || stage.lan) return [];
  return tiersOf(groups.flatMap((g) => {
    const rows = c.tables.find((t) => t.groupId === g.id)?.standings.rows ?? [];
    return [...new Set(rows.map((r) => r.place))].map((place) => rows.filter((r) => r.place === place).map((r) => r.teamId));
  }));
}

/** The final places known now, best first. */
export function finalPlaces(c: Contest): PlacedTier[] {
  const stage = lastStage(c);
  if (!stage) return [];
  return stage.kind === 'bracket' ? bracketPlaces(readBracket(inStage(c, stage))) : tablePlaces(c, stage);
}

/**
 * The teams of places `from` to `to`; empty when they are not known, which includes teams that
 * share a place on both sides of the edge (a prize for the third place alone, with two teams level
 * on 3 and 4).
 */
export function teamsOnPlaces(places: readonly PlacedTier[], from: number, to: number): string[] {
  const inside = places.filter((t) => t.to >= from && t.from <= to);
  return inside.length && inside[0].from === from && inside[inside.length - 1].to <= to ? inside.flatMap((t) => t.teamIds) : [];
}

/** The tournament's final: the last match of its bracket, with the id its counted games carry (its rematch's, when it was played again). */
export function finalMatch(c: Contest): ContestMatch | null {
  const stage = lastStage(c);
  const final = stage?.kind === 'bracket' ? readBracket(inStage(c, stage)).final : null;
  const again = final && c.matches.find((m) => m.kind === 'rematch' && m.status !== 'void' && m.replacesMatchId === final.id);
  return final && again ? { ...final, id: again.id } : final;
}

function lanMatch(m: ContestMatch, cfg: LQConfig): LQMatch | null {
  const [a, b = null] = teamsOf(m);
  if (!a || m.status === 'void' || m.kind !== 'regular') return null;
  const slot = (m.code ?? undefined) as LQMatch['slot'];
  const { r, finalStart } = scheduleOf(cfg);
  // A slot belongs to the group of four, then to the Final; the open group's matches have none.
  const stage = slot && slot !== 'tb' ? (m.round < finalStart ? 'A' : 'F') : (m.round <= r ? 'B' : 'P');
  const done = m.status === 'completed' || m.status === 'bye';
  return { id: m.id, stage, slot, round: m.round, a, b, sa: m.scoreA ?? 0, sb: m.scoreB ?? 0, done, winner: m.status === 'bye' ? a : m.winnerTeamId };
}

/** The LAN qualifier: once the open group's cut is known the teams below it play for places 7 and on; then two more go out in its Final. */
function outOfLan(c: Contest, stage: ContestStage, teamIds: string[]): Set<string> {
  const groupA = (stage.lan?.groupA ?? []).filter((id) => teamIds.includes(id));
  const groupB = teamIds.filter((id) => !groupA.includes(id));
  if (groupA.length !== 4 || groupB.length < 2) return new Set();
  const cfg = { groupA, groupB, seed: Object.fromEntries([...groupA, ...groupB].map((id, i) => [id, i + 1])), placementRounds: PLACEMENT_ROUNDS };
  const state = derive(cfg, inStage(c, stage).flatMap((m) => lanMatch(m, cfg) ?? []), { advanced: stage.lan?.advanced });
  return new Set([...(state.rest ?? []), ...state.fPlaces.slice(2)].filter((id): id is string => id !== null));
}

export interface Running { teamIds: string[]; of: number }

/**
 * The teams that can still win the tournament, of all that play in it; null before the draw. A team
 * counts as in until the results put it out: tables are not projected forward.
 */
export function stillIn(c: Contest, outOfPlay: ReadonlySet<string>): Running | null {
  const field = [...new Set([...c.groups.flatMap((g) => g.teamIds), ...c.matches.flatMap(teamsOf)])];
  const stage = lastStage(c);
  if (!stage || !c.matches.some((m) => teamsOf(m).length === 2)) return null;
  const left = (): string[] => {
    if (stage.kind === 'bracket') {
      const bracket = readBracket(inStage(c, stage));
      const [inside, out] = [fieldOf(bracket), eliminated(bracket)];
      if (inside) return field.filter((id) => inside.has(id) && !out.has(id));
      const before = c.stages.filter((s) => s.lan).flatMap((s) => [...outOfLan(c, s, teamsOfStage(c, s))]);
      return field.filter((id) => !out.has(id) && !before.includes(id));
    }
    const groups = groupsOf(c, stage);
    if (stage.lan) { const out = outOfLan(c, stage, teamsOfStage(c, stage)); return field.filter((id) => !out.has(id)); }
    return groups.length > 1 && inOrder(groups) ? groups[0].teamIds : field;
  };
  return { teamIds: left().filter((id) => !outOfPlay.has(id)), of: field.length };
}

const teamsOfStage = (c: Contest, stage: ContestStage) => groupsOf(c, stage).flatMap((g) => g.teamIds);
