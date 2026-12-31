// Rekordy and Kronika rekordów: the best single games of each statistic, and every game that beat all
// before it. Pure.

import { metric, type MetricKey } from '../metrics';
import type { Model, Perf } from '../model';
import { opponentOf, topPerfs } from '../rank';
import type { StatsLinks } from './directory';
import { short } from './leaders';

/** Rekordy, by kind. */
export const RECORD_GROUPS = [
  ['combat', ['kills', 'assists', 'kda', 'streak', 'heroDamage', 'hdpm', 'multi', 'score']],
  ['farm', ['gpm', 'xpm', 'lastHits', 'lhpm', 'denies', 'netWorth', 'neutralKills']],
  ['vision', ['wards', 'dewards', 'runes', 'stacks', 'heroHealing']],
  ['objectives', ['towerDamage', 'towerKills', 'roshanKills', 'courierKills']],
] as const satisfies readonly (readonly [string, readonly MetricKey[]])[];

/** One player's game that set a value. */
export interface Feat { player: string; team: string; hero: number; value: number; rival: string | null; /** The match's name in addresses. */ match: string | null; /** When the game began, in ms. */ at: number }
export interface RecordOf { key: MetricKey; best: Feat; /** The next three. */ next: { player: string; value: number }[] }
export type RecordsView = { group: string; records: RecordOf[] }[];

export const featOf = (key: MetricKey, links: StatsLinks) => (p: Perf): Feat => ({
  player: p.pid, team: p.tid, hero: p.heroId, value: short(metric(key).get(p)), rival: opponentOf(p)?.id ?? null, match: links.match(p.game.matchId), at: p.game.start * 1000,
});

export function recordsView(model: Model, links: StatsLinks): RecordsView {
  return RECORD_GROUPS.map(([group, keys]) => ({
    group,
    records: keys.flatMap((key): RecordOf[] => {
      const [best, ...next] = topPerfs(model, key, 4);
      if (!best || metric(key).get(best) <= 0) return [];
      return [{ key, best: featOf(key, links)(best), next: next.map((p) => ({ player: p.pid, value: short(metric(key).get(p)) })) }];
    }),
  })).filter((g) => g.records.length > 0);
}

/** Kronika's statistics. */
const CHRONICLE: readonly MetricKey[] = ['kills', 'assists', 'kda', 'streak', 'heroDamage', 'gpm', 'xpm', 'lastHits', 'netWorth', 'wards', 'dewards', 'stacks', 'heroHealing', 'towerDamage', 'score'];
/** No page shows more holders of one record than this. */
const HOLDERS = 9;

export interface ChronicleView { key: MetricKey; /** Oldest first; the last holds the record today. */ holders: Feat[] }

export function chronicleView(model: Model, links: StatsLinks): ChronicleView[] {
  return CHRONICLE.map((key): ChronicleView => {
    const m = metric(key);
    let best = 0;
    const falls = model.perfs.filter((p) => p.player && (!m.parsedOnly || p.parsed) && Number.isFinite(m.get(p)))
      .sort((a, b) => a.game.start - b.game.start || m.get(b) - m.get(a))
      .filter((p) => { if (m.get(p) <= best) return false; best = m.get(p); return true; });
    return { key, holders: falls.slice(-HOLDERS).map(featOf(key, links)) };
  }).filter((c) => c.holders.length > 0);
}
