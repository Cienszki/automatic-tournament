// Przegląd ("Scena"): seven topics, each with its best number and a stage of its own, what the last round
// or week changed, every player's own place, and whose heroes stand on the radar. Ids, numbers and keys;
// the words are the components'. Pure.

import { computeAchievements } from '../achievements';
import { metric, type MetricKey } from '../metrics';
import type { Model } from '../model';
import { radarHeroes } from '../radar';
import { rankPlayers, topPerfs } from '../rank';
import { seasonPeriods, winProb } from '../season';
import { topTier } from './achievements';
import { topHeroOf, type StatsLinks } from './directory';
import { eloView, type EloView } from './elo';
import { contestsIn, type Contest } from './heroes';
import { short } from './leaders';
import { rankingsView, type RankingsList } from './rankings';
import { featOf, type Feat } from './records';
import { teamOfTheWeekView, type BestOfPeriod } from './team-of-the-week';

/** Records people talk about, the loudest first. */
const RECORDS: readonly MetricKey[] = ['kills', 'heroDamage', 'assists', 'gpm', 'netWorth', 'heroHealing', 'lastHits', 'towerDamage', 'wards', 'stacks'];
/** What the podium turns through. */
const LEADERS: readonly MetricKey[] = ['kills', 'gpm', 'heroHealing', 'heroDamage', 'assists', 'towerDamage', 'wards', 'lastHits'];
/** How much of each list a stage has room for. */
const [PLACES, HEROES, RARE, LINES] = [5, 5, 6, 6];

export interface OverviewRecord { key: MetricKey; best: Feat }
/** An achievement, its highest metal somebody has, how many have it, and the best of them. */
export interface RareMedal { id: string; thresholds: readonly number[]; byTier: readonly number[]; tier: number; player: string; hero: number }
/** What a player did: their place at their position, and the record they stand highest in. */
export interface OwnNumbers { place: number | null; of: number; best: { key: MetricKey; value: number; place: number } | null }
/** The last part of the season: its key, the record it set (else the newest one), who climbed most, whom everybody banned. */
export interface LastPart { key: string; record: OverviewRecord | null; climb: { team: string; gain: number } | null; ban: { hero: number; bans: number } | null }

export interface OverviewView {
  ranks: RankingsList[];
  records: OverviewRecord[];
  leaders: { key: MetricKey; rows: { player: string; value: number }[] }[];
  heroes: Contest[];
  week: BestOfPeriod | null;
  achievements: { lit: number; total: number; rare: RareMedal[] };
  elo: EloView;
  last: LastPart | null;
  own: Record<string, OwnNumbers>;
  /** The heroes on the radar: by the team that looks at it (its next rival's), and for everybody else. */
  radar: { teams: Record<string, { rival: string; heroes: number[] }>; guest: number[] };
}

const best = (model: Model, key: MetricKey, links: StatsLinks): OverviewRecord[] => {
  const [p] = topPerfs(model, key, 1);
  return p?.player && metric(key).get(p) > 0 ? [{ key, best: featOf(key, links)(p) }] : [];
};

function achievementsOf(model: Model): OverviewView['achievements'] {
  const all = computeAchievements(model);
  const rare = all.filter((x) => x.unlocks.length).map((x) => ({ x, tier: topTier(x.byTier) }))
    .sort((a, b) => b.tier - a.tier || a.x.byTier[a.tier] - b.x.byTier[b.tier] || a.x.unlocks.length - b.x.unlocks.length).slice(0, RARE)
    .map(({ x, tier }): RareMedal => ({ id: x.a.id, thresholds: x.a.thresholds, byTier: x.byTier, tier, player: x.unlocks[0].player.id, hero: x.unlocks[0].perf?.heroId || topHeroOf(x.unlocks[0].player) }));
  return { lit: all.reduce((n, x) => n + x.byTier.filter(Boolean).length, 0), total: all.length * 3, rare };
}

/** Who gained the most Elo since `from`, by at least a point. */
function climbSince(model: Model, from: number): LastPart['climb'] {
  const now = new Map<string, number>();
  const before = new Map<string, number>();
  const played = new Set<string>();
  for (const g of [...model.games].sort((a, b) => a.start - b.start)) {
    const [a, b] = [now.get(g.radiant) ?? 1500, now.get(g.dire) ?? 1500];
    if (g.start >= from) for (const [id, r] of [[g.radiant, a], [g.dire, b]] as const) { played.add(id); if (!before.has(id)) before.set(id, r); }
    const won = (g.radiantWin ? 1 : 0) - winProb(a, b);
    now.set(g.radiant, a + 32 * won);
    now.set(g.dire, b - 32 * won);
  }
  const [top] = [...played].filter((id) => model.teamById.has(id)).map((team) => ({ team, gain: now.get(team)! - before.get(team)! })).sort((a, b) => b.gain - a.gain);
  return top && top.gain >= 1 ? { team: top.team, gain: Math.round(top.gain) } : null;
}

function lastPart(model: Model, format: string, records: OverviewRecord[]): LastPart | null {
  const last = seasonPeriods(model, format).list.filter((p) => p.perfs.length).at(-1);
  if (!last) return null;
  const from = Math.min(...last.perfs.map((p) => p.game.start));
  const [ban] = contestsIn(last.perfs).sort((a, b) => b.bans - a.bans);
  return {
    key: last.key, climb: climbSince(model, from), ban: ban?.bans ? { hero: ban.hero, bans: ban.bans } : null,
    record: records.find((r) => r.best.at >= from * 1000) ?? [...records].sort((a, b) => b.best.at - a.best.at)[0] ?? null,
  };
}

function ownNumbers(model: Model): Record<string, OwnNumbers> {
  const out: Record<string, OwnNumbers> = {};
  const scored = rankPlayers(model, 'score', 'avg', 1).filter((r) => Number.isFinite(r.value));
  const byRole = new Map<string | null | undefined, string[]>();
  for (const r of scored) byRole.set(r.player.role, [...(byRole.get(r.player.role) ?? []), r.player.id]);
  for (const p of model.players) if (p.games) out[p.id] = { place: (byRole.get(p.role)?.indexOf(p.id) ?? -1) + 1 || null, of: byRole.get(p.role)?.length ?? 0, best: null };
  for (const key of RECORDS) {
    rankPlayers(model, key, 'best').forEach((r, i) => {
      const own = out[r.player.id];
      if (own && r.value > 0 && i + 1 < (own.best?.place ?? Infinity)) own.best = { key, value: short(r.value), place: i + 1 };
    });
  }
  return out;
}

/** `rivals`: each team's next opponent; `next`: the opponent in the season's next match. */
export function overviewView(model: Model, format: string, links: StatsLinks, rivals: ReadonlyMap<string, string>, next: string | null): OverviewView {
  const records = RECORDS.flatMap((key) => best(model, key, links));
  const elo = eloView(model, format, links);
  return {
    ranks: rankingsView(model).map((l) => ({ ...l, rows: l.rows.slice(0, PLACES) })),
    records,
    leaders: LEADERS.flatMap((key) => {
      const rows = rankPlayers(model, key, 'avg').slice(0, 3);
      return rows.length === 3 ? [{ key, rows: rows.map((r) => ({ player: r.player.id, value: short(r.value) })) }] : [];
    }),
    heroes: [...model.heroes].filter((h) => h.heroId).sort((a, b) => b.contest - a.contest).slice(0, HEROES).map((h) => ({ hero: h.heroId, picks: h.picks, bans: h.bans, wins: h.wins })),
    week: teamOfTheWeekView(model, format).at(-1) ?? null,
    achievements: achievementsOf(model),
    elo: { ...elo, lines: elo.lines.slice(0, LINES), upsets: [] },
    last: lastPart(model, format, records),
    own: ownNumbers(model),
    radar: {
      teams: Object.fromEntries([...rivals].map(([team, rival]) => [team, { rival, heroes: radarHeroes(model, rival) }])),
      // After the last match the strongest teams stand for the next one, as nobody plays any more.
      guest: radarHeroes(model, next ?? elo.lines[1]?.team),
    },
  };
}
