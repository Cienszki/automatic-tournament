// Test helper: the tables, the crossbox and the brackets the old site showed, from the captured
// documents. The tables are the old hook's own code (scripts/tools/capture/published/old-home-tables.ts,
// usePDLData.ts at ce108a7); a row's mark is ported from DivisionStandingsTable.tsx, the bracket from
// what MirroredPlayoffBracket.tsx read (`playoff_matches`; Letnia's from `playoffs/main-playoffs`).

import { OWNER_CORRECTIONS } from '../../../../scripts/import/corrections';
import { homeTables } from '../../../../scripts/tools/capture/published/old-home-tables';
import type { Data, OldCapture } from './old-capture';

export interface OldRow { teamId: string; played: number; wins: number; draws: number; losses: number; points: number; schedule: number; games: [number, number]; mark: string | null }
export interface OldTable { id: string; name: string; rows: OldRow[] }
export interface OldBracketMatch {
  id: string;
  side: string;
  round: number;
  position: number;
  teams: [string | null, string | null];
  score: [number, number] | null;
  winner: string | null;
  /** The match and the slot its winner and its loser go to. */
  winnerTo: [string, 'a' | 'b'] | null;
  loserTo: [string, 'a' | 'b'] | null;
}

/** The captured documents with the owner's corrected scores and rule for 0:0, which the old site never had. */
export function withCorrections(capture: OldCapture): OldCapture {
  const fixed = new Map(OWNER_CORRECTIONS.flatMap((c) => (c.kind === 'match' && c.tournament === capture.slug && c.set.scoreA !== undefined ? [[c.matchId, c.set] as const] : [])));
  const docs = (kind: string) => capture.docs(kind).map((d) => {
    const set = kind === 'matches' || kind === 'playoff_matches' ? fixed.get(d.id) : undefined;
    if (!set) return d;
    const { teamA, teamB, result } = d.data;
    const data = { ...d.data, teamA: { ...teamA, score: set.scoreA }, teamB: { ...teamB, score: set.scoreB }, ...(result ? { result: { ...result, teamAScore: set.scoreA, teamBScore: set.scoreB } } : {}) };
    return { ...d, data };
  });
  return { ...capture, docs, nothingForNobody: true };
}

/**
 * The owner's rule of 2026-12-30: a match neither team came to (0:0) is lost by both and gives no
 * point. The old code gave a point each, so its rows are put right by hand: the two teams' own
 * numbers, and the schedule strength of everybody who took points from them.
 */
function withoutPointsForNobody(rows: OldRow[], done: { data: Data }[]): OldRow[] {
  const sides = done.map(({ data: { teamA: a, teamB: b } }) => ({ ids: [a.id, b.id] as string[], score: [a.score ?? 0, b.score ?? 0] as number[] }));
  const empty = (m: (typeof sides)[number]) => m.score[0] === 0 && m.score[1] === 0;
  const lost = (id: string) => sides.filter((m) => empty(m) && m.ids.includes(id)).length;
  const before = new Map(rows.map((r) => [r.teamId, r.points]));
  return rows.map((r) => {
    const less = sides.filter((m) => m.ids.includes(r.teamId)).reduce((sum, m) => {
      const me = m.ids.indexOf(r.teamId);
      const other = m.ids[1 - me];
      if (empty(m)) return sum + (before.get(other) ?? 0) / 2;
      return sum + lost(other) * (m.score[me] > m.score[1 - me] ? 1 : m.score[me] === m.score[1 - me] ? 0.5 : 0);
    }, 0);
    const n = lost(r.teamId);
    return { ...r, draws: r.draws - n, losses: r.losses + n, points: r.points - n, schedule: r.schedule - less };
  });
}

/** Ported from DivisionStandingsTable.tsx (`computeRowHighlightColor`). */
function oldMark(position: number, total: number, highlights: { color: string; count: number; from: string }[]): string | null {
  let topOffset = 0;
  let bottomOffset = 0;
  for (const h of highlights) {
    if (h.from === 'top') {
      if (position > topOffset && position <= topOffset + h.count) return h.color;
      topOffset += h.count;
    } else {
      const start = total - bottomOffset - h.count + 1;
      if (position >= start && position <= total - bottomOffset) return h.color;
      bottomOffset += h.count;
    }
  }
  return null;
}

/** The matches a group's table counts. */
const ofGroup = (capture: OldCapture, id: string) => capture.docs('matches').filter((m) => (m.data.divisionId || m.data.group_id) === id);

/**
 * Letnia lived in root collections: its groups list their teams, and a team's MMR is that of its
 * players. The table of its kind of tournament ("mmr-limited") is the same code.
 */
function documents(capture: OldCapture) {
  const teams = capture.docs('teams');
  if (!capture.legacy) return { divisions: capture.docs('divisions'), teams };
  const groups = capture.docs('groups');
  const groupOf = new Map(groups.flatMap((g) => Object.keys(g.data.standings).map((team) => [team, g.id] as const)));
  const mmr = (id: string) => capture.docs('teams.players').filter((p) => p.parent === id).reduce((s, p) => s + (Number(p.data.mmr) || 0), 0);
  return { divisions: groups.map((g) => ({ ...g, data: { name: g.data.name } as Data })), teams: teams.map((t) => ({ ...t, data: { ...t.data, divisionId: groupOf.get(t.id) ?? null, totalMMR: mmr(t.id) } as Data })) };
}

/** Every table of the tournament, a Swiss's own included. */
export function oldTables(capture: OldCapture): OldTable[] {
  const { divisions, teams } = documents(capture);
  return homeTables({ id: capture.slug, type: capture.type }, divisions, teams, capture.docs('matches')).map((d) => {
    const highlights = divisions.find((x) => x.id === d.id)!.data.highlights ?? [];
    const done = ofGroup(capture, d.id).filter((m) => m.data.status === 'completed');
    // The old hook read games won and lost from a stored total nobody wrote for groups; these are the matches' own.
    const games = (id: string): [number, number] => done.reduce<[number, number]>(([won, lost], { data: { teamA, teamB } }) => {
      const [own, other] = teamA.id === id ? [teamA, teamB] : teamB.id === id ? [teamB, teamA] : [{ score: 0 }, { score: 0 }];
      return [won + (own.score ?? 0), lost + (other.score ?? 0)];
    }, [0, 0]);
    const rows = d.teams.map((t): OldRow => ({
      teamId: t.teamId, played: t.matchesPlayed, wins: t.wins, draws: t.draws, losses: t.losses, points: t.points, schedule: t.neustadtlScore,
      games: games(t.teamId), mark: oldMark(t.position, d.teams.length, highlights),
    }));
    return { id: d.id, name: d.name, rows: capture.nothingForNobody ? withoutPointsForNobody(rows, done) : rows };
  });
}

/** Who met whom in each group, with the score of a finished match (FixtureCrossbox.tsx): `[team, team, score | null]`. */
export const oldMeetings = (capture: OldCapture, groupId: string) => ofGroup(capture, groupId).filter((m) => m.data.teamA?.id && m.data.teamB?.id).map(({ id, data }) => ({
  id, teams: [data.teamA.id, data.teamB.id] as [string, string], score: data.status === 'completed' ? [data.teamA.score, data.teamB.score] as [number, number] : null,
}));

const SLOT = { teamA: 'a', teamB: 'b' } as const;
const link = (id: unknown, slot: unknown, fallback: 'teamA' | 'teamB'): [string, 'a' | 'b'] | null => (id ? [String(id), SLOT[(slot ?? fallback) as 'teamA' | 'teamB']] : null);

function legacyBracket(capture: OldCapture): OldBracketMatch[] {
  const doc = capture.docs('playoffs')[0]?.data;
  if (!doc) return [];
  const structure = (doc.brackets as Data[]).flatMap((b) => b.matches as Data[]);
  const played = new Map(capture.docs('matches').filter((m) => m.data.playoff_match_id).map((m) => [m.data.playoff_match_id as string, m]));
  const slots = new Map(structure.flatMap((m) => [[m.teamASlotId, [played.get(m.id)!.id, 'a']], [m.teamBSlotId, [played.get(m.id)!.id, 'b']]] as [string, [string, 'a' | 'b']][]));
  return structure.map((s) => {
    const { id, data } = played.get(s.id)!;
    return {
      id, side: s.bracketType, round: s.round, position: s.position, teams: [data.teamA.id, data.teamB.id], score: [data.teamA.score, data.teamB.score],
      winner: data.winnerId, winnerTo: slots.get(s.winnerSlotId) ?? null, loserTo: slots.get(s.loserSlotId) ?? null,
    };
  });
}

/** The bracket's matches; a side that a free pass stood on has no team. */
export function oldBracket(capture: OldCapture): OldBracketMatch[] {
  if (capture.legacy) return legacyBracket(capture);
  const team = (t: Data | undefined) => (t?.id && !String(t.id).startsWith('__PLAYOFF_BYE__') ? String(t.id) : null);
  return capture.docs('playoff_matches').map(({ id, data }) => ({
    id, side: data.bracketType, round: data.round, position: data.position, teams: [team(data.teamA), team(data.teamB)],
    score: data.result && data.status !== 'bye' ? [data.result.teamAScore, data.result.teamBScore] : null, winner: data.result?.winnerId ?? null,
    winnerTo: link(data.nextWinnerMatchId, data.nextWinnerSlot, 'teamA'), loserTo: link(data.nextLoserMatchId, data.nextLoserSlot, 'teamB'),
  }));
}

/** The rounds the organizer committed, pairing by pairing, with the result of each match (`swissRounds`). */
export function oldRounds(capture: OldCapture) {
  const matches = new Map(capture.docs('matches').map((m) => [m.id, m.data]));
  return capture.docs('swissRounds').flatMap(({ data }) => (data.pairings as Data[]).map((p) => {
    const m = matches.get(p.matchId)!;
    const done = m.status === 'completed';
    return { id: p.matchId as string, round: data.round as number, stage: p.stage as string, teams: [p.teamAId, p.teamBId] as [string, string], score: done ? [m.teamA.score, m.teamB.score] as [number, number] : null };
  }));
}

/**
 * The two tables of the qualifier while its first part is played, worked out from the committed
 * rounds alone: series won, series lost, the difference of games, the seeding MMR, and the line after
 * the two that go on. The old site had only the final order, empty until its end; the rules are its
 * chart's. A capture from after the Swiss part needs its own words here.
 */
export function oldQualifier(capture: OldCapture): { id: string; rows: string[]; lines: [number, string][] }[] {
  const rounds = oldRounds(capture);
  if (!rounds.length) return [];
  const swiss = rounds.filter((m) => m.stage === 'B');
  if (rounds.some((m) => m.stage === 'F' || m.stage === 'P') || swiss.every((m) => m.score)) throw new Error(`${capture.slug}: the Swiss part is over in this capture`);
  const teams = capture.docs('teams');
  const four = capture.docs('tournaments')[0].data.swiss.lanQualifier.groupA as string[];
  const key = (id: string, stage: string) => {
    const mine = rounds.filter((m) => m.stage === stage && m.score && m.teams.includes(id)).map((m) => (m.teams[0] === id ? m.score! : [m.score![1], m.score![0]]));
    return [mine.filter(([own, other]) => own > other).length, -mine.filter(([own, other]) => own < other).length, mine.reduce((n, [own, other]) => n + own - other, 0), Number(teams.find((t) => t.id === id)!.data.seedMmr)];
  };
  const table = (id: string, stage: string, ids: string[], line: string) => {
    const keys = new Map(ids.map((team) => [team, key(team, stage)]));
    const by = (a: string, b: string) => keys.get(b)!.map((v, i) => v - keys.get(a)![i]).find((d) => d !== 0) ?? 0;
    return { id, rows: [...ids].sort(by), lines: [[2, line]] as [number, string][] };
  };
  return [table('seeded', 'A', four, 'lan'), table('swiss', 'B', teams.map((t) => t.id).filter((id) => !four.includes(id)), 'qualifierFinal')];
}
