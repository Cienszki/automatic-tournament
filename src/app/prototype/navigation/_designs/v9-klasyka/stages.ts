// Etap turnieju, without React: the stages of this tournament in order with their dates and which
// one is on, and what matters now in its format (Swiss records, group leaders and the line that
// qualifies, a single table, the playoffs' current round and the way to the final, the placings).

import { roundName } from '../../_shared/season/rounds';
import type { Season, SeasonMatch, Table, TableRow } from '../../_shared/season/season';
import type { Group, Team } from '../../_shared/season/world';

export type StepState = 'done' | 'now' | 'next';
export interface Step { id: string; kind: 'registration' | 'draw' | 'stage' | 'bracket' | 'final'; name: string; rounds?: number; start: number; end: number; state: StepState }

const real = (list: readonly SeasonMatch[]) => list.filter((m) => m.status !== 'bye');
/** The bracket's final: the match nothing comes after, not the one for third place. */
const isFinal = (m: { nextWinner: unknown; side: string | null }) => !m.nextWinner && m.side !== 'third_place';

/** The stages in order, with dates; the current one `now`. The bracket's final is a stage of its own. */
export function stepsOf(season: Season): Step[] {
  const { world } = season;
  const r = world.registration;
  const steps: Omit<Step, 'state'>[] = [
    { id: 'registration', kind: 'registration', name: '', start: r.opens, end: r.closes },
    { id: 'draw', kind: 'draw', name: '', start: r.draw, end: r.draw },
  ];
  for (const s of [...world.stages].sort((a, b) => a.position - b.position)) {
    const mine = world.matches.filter((m) => m.stageId === s.id && !m.bye);
    if (!mine.length) continue;
    const start = Math.min(...mine.map((m) => m.at ?? m.start));
    if (s.kind !== 'bracket') {
      const rounds = s.kind === 'swiss' ? Math.max(...mine.filter((m) => !m.lqSlot?.startsWith('tb')).map((m) => m.round)) : undefined;
      steps.push({ id: s.id, kind: 'stage', name: s.name, rounds, start, end: Math.max(...mine.map((m) => m.end)) });
      continue;
    }
    const final = mine.filter(isFinal).sort((a, b) => b.end - a.end)[0];
    const before = final ? mine.filter((m) => m !== final) : mine;
    if (before.length) steps.push({ id: s.id, kind: 'bracket', name: s.name, start, end: Math.max(...before.map((m) => m.end)) });
    if (final) steps.push({ id: `${s.id}:final`, kind: 'final', name: '', start: final.at ?? final.start, end: final.end });
  }
  const now = currentStep(season, steps);
  return steps.map((x, i) => ({ ...x, state: i < now || (now < 0 && season.phase === 'over') ? 'done' : i === now ? 'now' : 'next' }));
}

function currentStep(season: Season, steps: Omit<Step, 'state'>[]): number {
  if (season.phase === 'registration') return 0;
  if (season.phase === 'draw') return 1;
  if (season.phase === 'over') return -1;
  // The stage of the next match to be played (or the one on now).
  const open = season.live[0] ?? season.nextMatch ?? season.upcoming[0];
  if (!open) return steps.findIndex((x) => x.end > season.now);
  if (open.stageKind === 'bracket' && isFinal(open)) return steps.findIndex((x) => x.kind === 'final');
  return steps.findIndex((x) => x.id === open.stageId);
}

// -- What matters now ------------------------------------------------------------------------------

/** A team of the Swiss part: its series record so far, whether it is through or out, and whether it was seeded
 * (PDL S2's LAN qualifier: the four best seeds play a group of their own, at the same pace). */
export interface SwissTeam { team: Team; w: number; l: number; status: 'through' | 'out' | null; seeded: boolean }
export interface Bucket { w: number; l: number; teams: SwissTeam[] }
export interface GroupNow { group: Group; rows: TableRow[]; qualify: number | null }
export interface Placing { place: 1 | 2 | 3 | 4; shared: boolean; team: Team }

export type Now =
  | { kind: 'swiss'; buckets: Bucket[] }
  | { kind: 'groups'; groups: GroupNow[] }
  | { kind: 'table'; table: Table }
  | { kind: 'playoffs'; round: string; pairs: SeasonMatch[]; rounds: { name: string; state: StepState }[] }
  | { kind: 'placings'; places: Placing[] };

export function nowOf(season: Season): Now | null {
  switch (season.phase) {
    case 'registration': case 'draw': return null;
    case 'over': { const places = placingsOf(season); return places.length ? { kind: 'placings', places } : null; }
    case 'bracket': return playoffsOf(season);
    case 'stage': {
      if (season.has.swiss) return swissOf(season);
      if (!season.tables.length) return null;
      if (season.tables.length === 1) return { kind: 'table', table: season.tables[0] };
      return { kind: 'groups', groups: groupsOf(season) };
    }
  }
}

/** A team's series record over the given matches: a bye counts as a win, an unplayed match not at all. */
export function seriesRecord(id: string, list: readonly SeasonMatch[]): { w: number; l: number } {
  let w = 0; let l = 0;
  for (const m of list) {
    if (m.a !== id && m.b !== id) continue;
    if (m.status === 'bye') w++;
    else if (m.status === 'done') { if (m.winnerId === id) w++; else l++; }
  }
  return { w, l };
}

const STATUS_ORDER = { through: 0, null: 1, out: 2 } as const;

/** Every team in the column of its record, best record first; in a column the teams through first and the
 * teams out last, otherwise in the order given (the season's: best first). */
export function bucketsOf(field: readonly SwissTeam[]): Bucket[] {
  const map = new Map<string, Bucket>();
  for (const x of field) { const k = `${x.w}-${x.l}`; const b = map.get(k) ?? { w: x.w, l: x.l, teams: [] }; b.teams.push(x); map.set(k, b); }
  const order = (x: SwissTeam) => STATUS_ORDER[x.status ?? 'null'];
  for (const b of map.values()) b.teams = b.teams.map((x, i) => [x, i] as const).sort((p, q) => order(p[0]) - order(q[0]) || p[1] - q[1]).map(([x]) => x);
  return [...map.values()].sort((a, b) => b.w - a.w || a.l - b.l);
}

/** Swiss: every team by its record. In a LAN qualifier the seeded group plays at the same pace as the rest,
 * so a seeded team stands in the column of its record too, marked as seeded. */
function swissOf(season: Season): Now {
  const seededIds = new Set(season.has.lan ? season.world.bundle.lanGroupA : []);
  const played = season.matches.filter((m) => m.stageKind === 'swiss');
  const view = season.lan;
  const finalists = new Set(season.matches.filter((m) => m.lqStage === 'F').flatMap((m) => [m.a, m.b]));
  const statusOf = (id: string): SwissTeam['status'] => {
    const out = view?.sim.outcome[id];
    if (out && out.round <= view!.after) return out.lan ? 'through' : 'out';
    return finalists.has(id) && !seededIds.has(id) ? 'through' : null;
  };
  const field = season.teams.filter((x) => x.group).map((team) => ({ team, ...seriesRecord(team.id, played), status: statusOf(team.id), seeded: seededIds.has(team.id) }));
  return { kind: 'swiss', buckets: bucketsOf(field) };
}

/** How many of each group go on: the bracket's size shared by the groups (a league: its first division only). */
function qualifyOf(season: Season, index: number): number | null {
  const bracket = season.world.stages.find((s) => s.kind === 'bracket');
  const size = Number((bracket?.settings as { teams?: unknown } | undefined)?.teams) || 0;
  if (!size) return null;
  if (season.format === 'league') return index === 0 ? size : null;
  return Math.round(size / Math.max(1, season.tables.length));
}

function groupsOf(season: Season): GroupNow[] {
  return season.tables.map((x, i) => {
    const qualify = qualifyOf(season, i);
    const shown = Math.min(x.rows.length, qualify ? Math.max(4, qualify + 1) : 4);
    return { group: x.group, rows: x.rows.slice(0, shown), qualify: qualify && qualify < x.rows.length ? qualify : null };
  });
}

function playoffsOf(season: Season): Now | null {
  const bracket = real(season.bracket);
  const open = bracket.filter((m) => m.status === 'live' || m.status === 'upcoming').sort((a, b) => (a.status === 'live' ? -1 : 0) - (b.status === 'live' ? -1 : 0) || (a.at ?? Infinity) - (b.at ?? Infinity))[0];
  if (!open) return null;
  const round = roundName(open, season);
  const pairs = bracket.filter((m) => roundName(m, season) === round);
  const first = new Map<string, number>();
  for (const m of bracket) { const k = roundName(m, season); first.set(k, Math.min(first.get(k) ?? Infinity, m.at ?? m.start)); }
  const names = [...first].filter(([k]) => k !== roundName({ side: 'third_place', round: 0, nextWinner: null }, season)).sort((a, b) => a[1] - b[1]).map(([k]) => k);
  const at = names.indexOf(round);
  return { kind: 'playoffs', round, pairs, rounds: names.map((name, i) => ({ name, state: i < at ? 'done' : i === at ? 'now' : 'next' })) };
}

/** The final placings 1 to 4: the champion, the final's loser, then by how late each was knocked out. */
export function placingsOf(season: Season): Placing[] {
  const bracket = real(season.bracket).filter((m) => m.status === 'done');
  const final = bracket.filter(isFinal).sort((a, b) => b.end - a.end)[0];
  if (!final?.winnerId) return [];
  const champion = season.team(final.winnerId);
  const second = season.team(final.a === final.winnerId ? final.b : final.a);
  if (!champion || !second) return [];
  const out: Placing[] = [{ place: 1, shared: false, team: champion }, { place: 2, shared: false, team: second }];
  const third = bracket.find((m) => m.side === 'third_place');
  if (third?.winnerId) {
    const a = season.team(third.winnerId);
    const b = season.team(third.a === third.winnerId ? third.b : third.a);
    if (a) out.push({ place: 3, shared: false, team: a });
    if (b) out.push({ place: 4, shared: false, team: b });
    return out;
  }
  // Everybody else by the end of the bracket match that knocked them out, latest first.
  const lost = new Map<string, SeasonMatch>();
  for (const m of [...bracket].sort((a, b) => a.end - b.end)) {
    const loser = m.winnerId === m.a ? m.b : m.a;
    if (loser && loser !== champion.id && loser !== second.id) lost.set(loser, m);
  }
  const rest = [...lost].sort((a, b) => b[1].end - a[1].end).slice(0, 2);
  const shared = rest.length === 2 && roundName(rest[0][1], season) === roundName(rest[1][1], season);
  rest.forEach(([id], i) => { const team = season.team(id); if (team) out.push({ place: (3 + (shared ? 0 : i)) as 3 | 4, shared, team }); });
  return out;
}
