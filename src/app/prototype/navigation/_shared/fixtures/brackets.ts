// FIXTURE: a bracket of any size (`&fill=8`, `&fill=12`, `&fill=32`, `&fill=16d` for a double one),
// to see how the page holds 4 to 32 teams. The season's teams repeat, the first rounds are played by
// a fixed rule and the rest is open. Nothing else reads it.

import type { Season, SeasonMatch } from '../season/season';

const HOUR = 3600_000;

export function filledBracket(season: Season, fill: string): SeasonMatch[] | null {
  const n = Math.min(32, Math.max(4, parseInt(fill, 10) || 0));
  const double = fill.endsWith('d');
  const like = season.world.matches.find((m) => m.stageKind === 'bracket');
  const teams = season.world.teams;
  if (!like || !teams.length || !parseInt(fill, 10)) return null;
  const size = 2 ** Math.ceil(Math.log2(double ? 2 ** Math.round(Math.log2(n)) : n));
  const seed = (i: number) => (i < n ? teams[i % teams.length].id : null);
  const make = (id: string, side: string, round: number, position: number, next: SeasonMatch['nextWinner'], over: Partial<SeasonMatch> = {}): SeasonMatch => ({
    ...like, id, slug: id, code: null, a: null, b: null, side, round, position, nextWinner: next, nextLoser: null, feederA: null, feederB: null, games: [], scoreA: null, scoreB: null,
    winnerId: null, forfeit: false, bye: false, bestOf: side === 'final' ? 5 : 3, at: season.now + (round * 3 + position * 0.1 - 7) * 24 * HOUR, status: 'upcoming', ...over,
  } as SeasonMatch);
  const rounds = Math.log2(size);
  const out: SeasonMatch[] = [];
  const byId = new Map<string, SeasonMatch>();
  const add = (m: SeasonMatch) => { out.push(m); byId.set(m.id, m); };
  const upTo = double ? rounds : rounds - 1;
  const slot = (i: number): 'a' | 'b' => (i % 2 ? 'b' : 'a');
  for (let r = 1; r <= upTo; r++) {
    for (let i = 0; i < size / 2 ** r; i++) {
      const last = r === upTo;
      add(make(`fill-u${r}-${i}`, 'upper', r, i + 1, { matchId: last ? 'fill-final' : `fill-u${r + 1}-${i >> 1}`, slot: slot(i) }));
    }
  }
  if (double) {
    const lower = 2 * (rounds - 1);
    for (let r = 1; r <= lower; r++) {
      const count = size / 2 ** (Math.ceil(r / 2) + 1);
      for (let i = 0; i < count; i++) {
        const halves = r % 2 === 0;
        add(make(`fill-l${r}-${i}`, 'lower', r, i + 1, r === lower ? { matchId: 'fill-final', slot: 'b' } : { matchId: `fill-l${r + 1}-${halves ? i >> 1 : i}`, slot: halves ? slot(i) : 'a' }));
      }
    }
  }
  if (double) {
    // The losers of the first round meet one another, later ones the winners of the lower bracket.
    for (const m of out.filter((x) => x.side === 'upper')) {
      const i = m.position - 1;
      m.nextLoser = m.round === 1 ? { matchId: `fill-l1-${i >> 1}`, slot: slot(i) } : { matchId: `fill-l${2 * m.round - 2}-${i}`, slot: 'b' };
    }
  }
  add(make('fill-final', 'final', double ? 1 : rounds, 1, null));
  // Seeds meet as usual: 1 with the last, 2 with the last but one.
  let order = [0];
  while (order.length < size) order = order.flatMap((x) => [x, order.length * 2 - 1 - x]);
  for (let i = 0; i < size / 2; i++) { const m = byId.get(`fill-u1-${i}`)!; m.a = seed(order[2 * i]); m.b = seed(order[2 * i + 1]); }
  for (const m of out) for (const [next, result] of [[m.nextWinner, 'winner'], [m.nextLoser, 'loser']] as const) {
    const to = next && byId.get(next.matchId);
    if (to) to[next.slot === 'a' ? 'feederA' : 'feederB'] = { matchId: m.id, result };
  }
  const advance = (m: SeasonMatch, winner: string | null) => { const to = m.nextWinner && byId.get(m.nextWinner.matchId); if (to && winner) to[m.nextWinner!.slot] = winner; };
  for (const m of out.filter((x) => x.side === 'upper' && x.round <= Math.max(1, rounds - 2))) {
    if (!m.a || !m.b) { m.status = 'bye'; m.winnerId = m.a ?? m.b; advance(m, m.winnerId); continue; }
    if (m.round === rounds - 2 && m.round > 1 && m.position === 2) { m.status = 'live'; m.scoreA = 1; m.scoreB = 0; continue; }
    const upset = (m.position + m.round) % 3 === 0;
    m.status = 'done'; m.scoreA = upset ? 1 : 2; m.scoreB = upset ? 2 : m.position % 2; m.winnerId = upset ? m.b : m.a;
    advance(m, m.winnerId);
    const down = m.nextLoser && byId.get(m.nextLoser.matchId);
    if (down) down[m.nextLoser!.slot] = m.winnerId === m.a ? m.b : m.a;
  }
  return out;
}
