// FIXTURE: games for invented matches. Each side replays, a little more quietly, one of its own
// real games with the same result, so line-ups, heroes and numbers look like that team. Numbers are
// never above the real ones, so no invented game takes a record.

import type { StatsDataset } from '@/features/stats';
import { mulberry32 } from '@/lib/lan-qualifier/engine';
import type { MatchDraft } from '../season/world';

type PerfRow = StatsDataset['perfs'][number];
interface Source { game: StatsDataset['games'][number]; rows: PerfRow[]; won: boolean }

function sourcesOf(ds: StatsDataset): Map<string, Source[]> {
  const rows = new Map<string, PerfRow[]>();
  for (const row of ds.perfs) {
    const key = `${row[0]}:${row[2]}`;
    rows.set(key, [...(rows.get(key) ?? []), row]);
  }
  const out = new Map<string, Source[]>();
  ds.games.forEach((game, i) => {
    for (const team of [game.radiant, game.dire]) {
      const mine = rows.get(`${i}:${team}`) ?? [];
      if (mine.length !== 5) continue;
      out.set(team, [...(out.get(team) ?? []), { game, rows: mine, won: game.radiantWin === (team === game.radiant) }]);
    }
  });
  return out;
}

/** Which side takes each game of a series: the loser's wins come first. */
function gameWinners(m: MatchDraft): string[] {
  const aWins = m.winnerId === m.a;
  const [winner, loser] = aWins ? [m.a!, m.b!] : [m.b!, m.a!];
  const losses = Math.min(m.scoreA, m.scoreB);
  return [...Array(losses).fill(loser) as string[], ...Array(Math.max(m.scoreA, m.scoreB)).fill(winner) as string[]];
}

const heroesOf = (s: Source) => new Set(s.rows.map((r) => r[3]));

function pick(list: Source[] | undefined, won: boolean, rng: () => number, avoid?: Set<number>): Source | null {
  if (!list?.length) return null;
  const same = list.filter((s) => s.won === won);
  const pool = same.length ? same : list;
  const start = Math.floor(rng() * pool.length);
  for (let i = 0; i < pool.length; i++) {
    const s = pool[(start + i) % pool.length];
    if (!avoid || ![...heroesOf(s)].some((h) => avoid.has(h))) return s;
  }
  return pool[start];
}

/** The dataset with the games of every invented match added. */
export function inventGames(ds: StatsDataset, drafts: readonly MatchDraft[]): StatsDataset {
  const open = drafts.filter((m) => m.invented && m.a && m.b && m.scoreA + m.scoreB > 0);
  if (!open.length) return ds;
  const sources = sourcesOf(ds);
  const games = [...ds.games];
  const perfs = [...ds.perfs];
  for (const m of open) {
    const rng = mulberry32([...m.id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7));
    let clock = m.start + 4 * 60_000;
    gameWinners(m).forEach((winner, n) => {
      const [radiant, dire] = n % 2 ? [m.b!, m.a!] : [m.a!, m.b!];
      const left = pick(sources.get(radiant), winner === radiant, rng);
      const right = pick(sources.get(dire), winner === dire, rng, left ? heroesOf(left) : undefined);
      if (!left || !right) return;
      const duration = Math.round(1700 + rng() * 1100);
      const calm = 0.8 + rng() * 0.15;
      const index = games.length;
      const picked = new Set([...heroesOf(left), ...heroesOf(right)]);
      const bans = left.game.pb.filter(([hero, isPick]) => !isPick && !picked.has(hero));
      const picks = [...left.rows.map((r) => [r[3], 0] as const), ...right.rows.map((r) => [r[3], 1] as const)];
      games.push({
        id: `${m.id}-g${n + 1}`, matchId: m.id, radiant, dire, radiantWin: winner === radiant, duration, start: Math.round(clock / 1000), firstBlood: Math.round(40 + rng() * 200),
        pb: [...bans.map(([hero, , team], i): [number, number, number, number] => [hero, 0, team, i]), ...picks.map(([hero, team], i): [number, number, number, number] => [hero, 1, team, bans.length + i])],
      });
      for (const [team, side] of [[radiant, left], [dire, right]] as const) {
        for (const row of side.rows) {
          const [, player, , hero, ...numbers] = row;
          perfs.push([index, player, team, hero, ...numbers.map((x) => Math.floor(x * calm))]);
        }
      }
      clock += duration * 1000 + 9 * 60_000;
    });
    m.end = clock - 9 * 60_000;
  }
  return { ...ds, games, perfs };
}
