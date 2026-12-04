// The replay bar's axis: the season from the opening of registration to the last match known now.
// Days with matches get room in proportion to how many there are, days without them very little, so
// that 84 or 93 matches stay readable on one line. `u` is the position along the bar, 0 to 1.

import { PERF_NUM_FIELDS } from '@/features/stats/domain/types';
import { metric, type MetricKey } from '@/features/stats/domain/metrics';
import type { Season, SeasonMatch } from '../../_shared/season/season';
import { dayKey, HOUR } from '../../_shared/season/time';

export interface Day { key: string; start: number; end: number; u0: number; u1: number; matches: SeasonMatch[] }
export interface Marker { m: SeasonMatch; u: number; lane: number; day: Day }
export interface RecordMark { key: MetricKey; label: string; value: number; at: number; u: number; name: string }
export interface Chapter { id: string; name: string; kind: 'registration' | 'stage' | 'bracket'; u0: number; u1: number }

export interface Axis {
  start: number;
  end: number;
  days: Day[];
  markers: Marker[];
  lanes: number;
  records: RecordMark[];
  chapters: Chapter[];
  u: (t: number) => number;
  t: (u: number) => number;
  dayAt: (t: number) => Day | null;
  /** When registration closes, on the bar. */
  deadline: number;
}

const RECORD_KEYS: MetricKey[] = ['kills', 'assists', 'gpm', 'xpm', 'heroDamage', 'netWorth', 'lastHits', 'towerDamage', 'heroHealing'];
const FIELD: Partial<Record<MetricKey, number>> = Object.fromEntries(RECORD_KEYS.map((k) => [k, 3 + PERF_NUM_FIELDS.indexOf(k as never)]));

/** Every best performance that was beaten, when it was beaten (after the first tenth of the games, so the first evening is not all records). */
function recordFalls(season: Season, until: number): Omit<RecordMark, 'u'>[] {
  const ds = season.world.dataset;
  const order = ds.games.map((g, i) => ({ i, end: (g.start + g.duration) * 1000 })).filter((g) => g.end <= until).sort((a, b) => a.end - b.end);
  const rows = new Map<number, typeof ds.perfs>();
  for (const r of ds.perfs) rows.set(r[0], [...(rows.get(r[0]) ?? []), r]);
  const names = new Map(ds.players.map((p) => [p.id, p.name]));
  const best = new Map<MetricKey, number>();
  const out: Omit<RecordMark, 'u'>[] = [];
  const quiet = Math.ceil(order.length / 10);
  order.forEach(({ i, end }, n) => {
    for (const key of RECORD_KEYS) {
      const f = FIELD[key];
      if (f === undefined || f < 3) continue;
      let top: { v: number; pid: string } | null = null;
      for (const r of rows.get(i) ?? []) { const v = r[f] as number; if (!top || v > top.v) top = { v, pid: r[1] }; }
      if (!top) continue;
      const was = best.get(key) ?? -Infinity;
      if (top.v > was) {
        best.set(key, top.v);
        if (n >= quiet) out.push({ key, label: metric(key).label, value: top.v, at: end, name: names.get(top.pid) ?? '?' });
      }
    }
  });
  return out;
}

export function buildAxis(season: Season): Axis {
  const { world } = season;
  const zone = world.timeZone;
  const known = season.matches.filter((m) => m.status !== 'bye' && (m.at !== null || m.status === 'done'));
  const start = world.registration.opens;
  const first = world.matches.find((m) => !m.bye && m.at !== null)?.at ?? world.registration.closes;
  // Before the season the bar already runs to the first match: the weeks to come, with the deadline.
  const lastKnown = Math.max(season.now, ...known.map((m) => m.end), season.drawn ? 0 : Math.max(world.registration.closes, first));
  const end = lastKnown + 6 * HOUR;
  // Day boundaries in the tournament's zone.
  const bounds: number[] = [start];
  let key = dayKey(start, zone);
  for (let t = start + HOUR; t < end; t += HOUR) { const k = dayKey(t, zone); if (k !== key) { key = k; bounds.push(t); } }
  bounds.push(end);
  const byDay = new Map<string, SeasonMatch[]>();
  for (const m of known) { const k = dayKey(m.at ?? m.start, zone); byDay.set(k, [...(byDay.get(k) ?? []), m]); }
  const raw = bounds.slice(0, -1).map((s, i) => { const k = dayKey(s, zone); const matches = (byDay.get(k) ?? []).sort((a, b) => (a.at ?? a.start) - (b.at ?? b.start)); return { key: k, start: s, end: bounds[i + 1], matches, w: matches.length ? 1 + 0.32 * matches.length : 0.16 }; });
  const total = raw.reduce((s, d) => s + d.w, 0);
  let acc = 0;
  const days: Day[] = raw.map((d) => { const u0 = acc / total; acc += d.w; return { key: d.key, start: d.start, end: d.end, u0, u1: acc / total, matches: d.matches }; });
  const find = (t: number): number => { let lo = 0; let hi = days.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (days[mid].start <= t) lo = mid; else hi = mid - 1; } return lo; };
  const u = (t: number) => {
    if (t <= start) return 0;
    if (t >= end) return 1;
    const d = days[find(t)];
    return d.u0 + ((d.u1 - d.u0) * (t - d.start)) / (d.end - d.start);
  };
  const tOf = (x: number) => {
    const c = Math.min(1, Math.max(0, x));
    let lo = 0; let hi = days.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (days[mid].u0 <= c) lo = mid; else hi = mid - 1; }
    const d = days[lo];
    return d.start + ((d.end - d.start) * (c - d.u0)) / Math.max(1e-9, d.u1 - d.u0);
  };
  const markers: Marker[] = [];
  let lanes = 1;
  for (const d of days) {
    // A matchday's matches stand side by side across its width, in the order they began.
    d.matches.forEach((m, i) => {
      const n = d.matches.length;
      markers.push({ m, u: d.u0 + ((d.u1 - d.u0) * (i + 0.5)) / n, lane: 0, day: d });
      lanes = Math.max(lanes, 1);
    });
  }
  const chapters: Chapter[] = season.phases.map((p) => ({ id: p.id, name: p.name, kind: p.kind, u0: u(p.start), u1: u(Math.min(p.end, end)) })).filter((c) => c.u1 > c.u0);
  const records = recordFalls(season, season.now).map((r) => ({ ...r, u: u(r.at) }));
  return { start, end, days, markers, lanes, records, chapters, u, t: tOf, dayAt: (t) => days[find(t)] ?? null, deadline: u(world.registration.closes) };
}
