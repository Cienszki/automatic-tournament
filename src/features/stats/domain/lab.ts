// Laboratorium: what the chart can put on an axis for players, teams and heroes, and the sums of a chart
// of points: round ticks, the closest line with Pearson's r, the median. Pure.

import { fmtClock, fmtPct, METRICS, type MetricKey } from './metrics';
import type { HeroX, PlayerX, TeamX } from './model';

export type LabKind = 'players' | 'teams' | 'heroes';
export const LAB_KINDS: readonly LabKind[] = ['players', 'teams', 'heroes'];

type Format = 'clock' | 'percent' | 'thousands' | 0 | 1 | 2;
export interface LabAxis {
  key: string;
  /** Its name: a statistic's (`statistic.name.*`), or one of the page's own (`statsPages.lab.axis.*`). */
  metric?: MetricKey;
  /** `statsPages.lab.unit.*`. */
  unit: string;
  format: Format;
  /** Less is better. */
  low?: boolean;
}

const UNIT: Partial<Record<MetricKey, string>> = { score: 'points', gpm: 'gold', xpm: 'experience', hdpm: 'damage', lhpm: 'lastHits', kp: 'shareOfKills', kda: 'kda' };
const PLAYER_METRICS = ['score', 'kills', 'deaths', 'assists', 'kda', 'kp', 'gpm', 'xpm', 'lastHits', 'lhpm', 'denies', 'hdpm', 'heroDamage', 'netWorth', 'towerDamage', 'heroHealing', 'wards', 'dewards', 'stacks', 'runes', 'streak'] as const satisfies readonly MetricKey[];

type Of<E> = LabAxis & { get: (e: E) => number };
const players: Of<PlayerX>[] = [
  ...PLAYER_METRICS.map((key): Of<PlayerX> => ({ key, metric: key, unit: UNIT[key] ?? 'perGame', format: key === 'kp' ? 'percent' : (METRICS[key].avgDigits as 0 | 1 | 2), low: METRICS[key].better === 'low', get: (p) => p.agg[key].avg ?? 0 })),
  { key: 'wr', unit: 'shareOfGames', format: 'percent', get: (p) => p.wr },
  { key: 'games', unit: 'games', format: 0, get: (p) => p.games },
  { key: 'pool', unit: 'heroes', format: 0, get: (p) => p.heroes.length },
];
const teams: Of<TeamX>[] = [
  { key: 'wr', unit: 'shareOfGames', format: 'percent', get: (t) => t.wr },
  { key: 'kills', metric: 'kills', unit: 'perGame', format: 1, get: (t) => t.avg.kills },
  { key: 'deaths', metric: 'deaths', unit: 'perGame', format: 1, low: true, get: (t) => t.avg.deaths },
  { key: 'gpm', metric: 'gpm', unit: 'teamGold', format: 0, get: (t) => t.avg.gpm },
  { key: 'damage', unit: 'toHeroes', format: 'thousands', get: (t) => t.avg.heroDamage },
  { key: 'buildings', unit: 'damagePerGame', format: 'thousands', get: (t) => t.avg.towerDamage },
  { key: 'wards', unit: 'perGame', format: 1, get: (t) => t.avg.wards },
  { key: 'dewards', unit: 'perGame', format: 1, get: (t) => t.avg.dewards },
  { key: 'stacks', unit: 'perGame', format: 1, get: (t) => t.avg.stacks },
  { key: 'roshans', unit: 'perGame', format: 2, get: (t) => t.avg.roshans },
  { key: 'duration', unit: 'minutes', format: 'clock', get: (t) => t.avg.duration },
  { key: 'pool', unit: 'heroes', format: 0, get: (t) => t.heroPicks.length },
];
const heroes: Of<HeroX>[] = [
  { key: 'picks', unit: 'games', format: 0, get: (h) => h.picks },
  { key: 'bans', unit: 'games', format: 0, get: (h) => h.bans },
  { key: 'wr', unit: 'shareOfGames', format: 'percent', get: (h) => h.wr },
  { key: 'kills', metric: 'kills', unit: 'perGame', format: 1, get: (h) => h.avgK },
  { key: 'deaths', metric: 'deaths', unit: 'perGame', format: 1, low: true, get: (h) => h.avgD },
  { key: 'assists', metric: 'assists', unit: 'perGame', format: 1, get: (h) => h.avgA },
  { key: 'gpm', metric: 'gpm', unit: 'gold', format: 0, get: (h) => h.avgGpm },
  { key: 'players', unit: 'players', format: 0, get: (h) => h.players.length },
];
export const LAB_AXES = { players, teams, heroes } as const;

/** Two axes that say something together; the first pair of a kind is the one it opens with. */
export const LAB_PAIRS: Record<LabKind, readonly (readonly [x: string, y: string, word: string])[]> = {
  players: [['gpm', 'hdpm', 'farm'], ['deaths', 'kills', 'fights'], ['wards', 'dewards', 'vision'], ['kp', 'wr', 'share']],
  teams: [['kills', 'wr', 'kills'], ['wards', 'deaths', 'wards'], ['pool', 'wr', 'pool']],
  heroes: [['picks', 'wr', 'picks'], ['bans', 'picks', 'bans']],
};

export function labFormat(format: Format, locale: string): (v: number) => string {
  if (format === 'percent') return fmtPct;
  if (format === 'clock') return fmtClock;
  if (format === 'thousands') return (v) => (v / 1000).toLocaleString(locale, { maximumFractionDigits: 1 });
  return (v) => v.toLocaleString(locale, { maximumFractionDigits: format });
}

/** Round numbers across a range, and how far apart they are. */
export function ticksOf(low: number, high: number, about: number): { at: number[]; step: number } {
  const raw = (high - low) / Math.max(1, about);
  const power = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((k) => k * power).find((k) => k >= raw) ?? 10 * power;
  const at: number[] = [];
  for (let v = Math.ceil(low / step) * step; v <= high + step * 1e-6; v += step) at.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return { at, step };
}

/** The straight line closest to all points, y = a + b·x, and Pearson's r. */
export function closestLine(points: readonly { x: number; y: number }[]): { a: number; b: number; r: number } {
  const n = points.length;
  if (!n) return { a: 0, b: 0, r: 0 };
  const [mx, my] = [points.reduce((s, p) => s + p.x, 0) / n, points.reduce((s, p) => s + p.y, 0) / n];
  let [sxy, sxx, syy] = [0, 0, 0];
  for (const p of points) { sxy += (p.x - mx) * (p.y - my); sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; }
  const b = sxx ? sxy / sxx : 0;
  return { b, a: my - b * mx, r: sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0 };
}

export function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;
}

/** How strong a link is, in four words. */
export const strengthOf = (r: number): 'none' | 'weak' | 'clear' | 'strong' => { const a = Math.abs(r); return a < 0.2 ? 'none' : a < 0.45 ? 'weak' : a < 0.7 ? 'clear' : 'strong'; };
