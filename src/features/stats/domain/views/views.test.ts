// The pages' own numbers against a plain count of the published games: what a page adds to the season's
// model (order, cuts, pairs of heroes, steps of the draft) is checked from the raw rows, not from the model
// it was made of. Also what each page says when the season is short.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { deriveModel } from '../derive';
import { heroName } from '../heroes';
import { eloNow, profiles, seasonPeriods, SUBJECTS, winProb } from '../season';
import { PERF_NUM_FIELDS, type StatsDataset } from '../types';
import { achievementsView } from './achievements';
import { collectionView } from './collection';
import type { StatsLinks } from './directory';
import { eloView } from './elo';
import { contestsIn, draftView, heroesView, matchupsView, metaView, strength } from './heroes';
import { LEADER_KEYS, leadersView } from './leaders';
import { overviewView } from './overview';
import { pastView } from './past';
import { rankingsView } from './rankings';
import { chronicleView, recordsView } from './records';
import { alike, nearest, twinsView } from './twins';

const load = (slug: string) => JSON.parse(readFileSync(join(__dirname, '../../../../../fixtures/exports', slug, 'published/stats-dataset.json'), 'utf8')) as StatsDataset;
const LINKS: StatsLinks = { team: () => null, player: () => null, match: (id) => id };

/** A performance's own column. */
const column = (field: (typeof PERF_NUM_FIELDS)[number]) => 3 + PERF_NUM_FIELDS.indexOf(field);
interface Row { game: number; player: string; team: string; hero: number; won: boolean; of: (field: (typeof PERF_NUM_FIELDS)[number]) => number }
function rowsOf(ds: StatsDataset): Row[] {
  return ds.perfs.map((p) => {
    const g = ds.games[p[0]];
    const team = String(p[2]);
    return { game: p[0], player: p[1], team, hero: Number(p[column('heroId')]), won: g.radiantWin === (g.radiant === team), of: (field) => Number(p[column(field)] ?? 0) };
  });
}
const counted = <T,>(list: readonly T[], key: (x: T) => unknown, value: unknown) => list.filter((x) => key(x) === value).length;

describe.each([['pdl-s2', 'swiss'], ['wiosenna', 'mmr-limited']])('the pages of %s', (slug, format) => {
  const ds = load(slug);
  const model = deriveModel(ds);
  const rows = rowsOf(ds);

  it('Bohaterowie: picks, bans, wins and who played a hero', () => {
    const { heroes } = heroesView(model);
    for (const h of heroes) {
      const own = rows.filter((r) => r.hero === h.id);
      expect([h.picks, h.wins, h.bans], heroName(h.id)).toEqual([own.length, own.filter((r) => r.won).length, ds.games.flatMap((g) => g.pb).filter(([hero, pick]) => hero === h.id && !pick).length]);
      for (const [player, games, wins] of h.players) expect([games, wins]).toEqual([counted(own, (r) => r.player, player), own.filter((r) => r.player === player && r.won).length]);
    }
    expect(new Set(heroes.map((h) => h.id))).toEqual(new Set([...rows.map((r) => r.hero), ...ds.games.flatMap((g) => g.pb).map(([hero]) => hero)].filter(Boolean)));
  });

  it('Pokój draftu: each step’s heroes, and how often the first pick wins', () => {
    const { steps, firstWins } = draftView(model);
    const games = ds.games.filter((g) => g.pb.length >= 10).map((g) => ({ ...g, pb: [...g.pb].sort((a, b) => a[3] - b[3]) }));
    steps.forEach((step, i) => { for (const [hero, times] of step.heroes) expect(counted(games, (g) => g.pb[i]?.[0], hero)).toBe(times); });
    expect(steps.filter((s) => s.pick).map((s) => s.no)).toEqual(Array.from({ length: 10 }, (_, i) => i + 1));
    const won = games.filter((g) => { const first = g.pb.find(([, pick]) => pick)!; return (first[2] === 0) === g.radiantWin; }).length;
    expect(firstWins).toBeCloseTo(won / games.length, 10);
  });

  it('Duety i kontry: games and wins of a pair together and against each other', () => {
    for (const h of matchupsView(model).slice(0, 12)) {
      const games = rows.filter((r) => r.hero === h.id);
      const count = (other: number, together: boolean) => {
        const met = games.filter((r) => rows.some((x) => x.game === r.game && x.hero === other && (x.team === r.team) === together));
        return [met.length, met.filter((r) => r.won).length];
      };
      for (const [other, n, wins] of h.beside) expect([n, wins]).toEqual(count(other, true));
      for (const [other, n, wins] of h.against) expect([n, wins]).toEqual(count(other, false));
      const order = h.beside.map(([, n, wins]) => strength(n, wins));
      expect(order).toEqual([...order].sort((a, b) => b - a));
    }
  });

  it('Meta: the parts hold every game once; the first has nothing to compare with', () => {
    const parts = metaView(model, format);
    expect(parts[0].up).toBeNull();
    expect(parts.slice(1).every((p) => p.up && p.down)).toBe(true);
    expect(contestsIn(model.perfs).reduce((sum, c) => sum + c.picks, 0)).toBe(rows.filter((r) => r.hero).length);
    for (const p of parts) for (const [, share] of [...p.up ?? [], ...p.down ?? []]) expect(share).toBeLessThanOrEqual(1);
  });

  it('Kolekcja: how many heroes a team has played, the most first', () => {
    const { teams, groups } = collectionView(model);
    for (const t of teams) expect(t.heroes.length).toBe(new Set(rows.filter((r) => r.team === t.id && r.hero).map((r) => r.hero)).size);
    expect(teams.map((t) => t.heroes.length)).toEqual(teams.map((t) => t.heroes.length).sort((a, b) => b - a));
    expect(groups.flatMap((g) => g.heroes).length).toBeGreaterThan(120);
  });

  it('Rekordy and Kronika: the best game of all, and how the record was broken', () => {
    const chronicle = new Map(chronicleView(model, LINKS).map((c) => [c.key, c.holders]));
    for (const r of recordsView(model, LINKS).flatMap((g) => g.records)) {
      if (r.key === 'kills' || r.key === 'assists' || r.key === 'gpm') expect(r.best.value).toBe(Math.max(...rows.map((x) => x.of(r.key as 'kills'))));
      const steps = chronicle.get(r.key);
      if (!steps) continue;
      expect(steps.at(-1)!.value, r.key).toBe(r.best.value);
      expect(steps.map((s) => s.value), r.key).toEqual([...steps.map((s) => s.value)].sort((a, b) => a - b));
    }
  });

  it('Liderzy: averages, totals and best games of each player', () => {
    const { people, lists } = leadersView(model);
    expect(Object.keys(lists)).toEqual([...LEADER_KEYS]);
    for (const [i, value] of lists.kills!.total) expect(rows.filter((r) => r.player === people[i]).reduce((sum, r) => sum + r.of('kills'), 0)).toBe(value);
    for (const [i, value] of lists.kills!.best) expect(Math.max(...rows.filter((r) => r.player === people[i]).map((r) => r.of('kills')))).toBe(value);
  });

  it('Ranking Elo: points only change hands, every line reaches the last day, and a surprise is one', () => {
    const { lines, stops, upsets } = eloView(model, format, LINKS);
    expect(lines.reduce((sum, l) => sum + l.rating, 0)).toBeCloseTo(1500 * lines.length, 0);
    for (const l of lines) { expect(l.at).toHaveLength(stops.length + 1); expect(l.at.at(-1)).toBeCloseTo(l.rating, 0); }
    expect(lines.map((l) => l.rating)).toEqual(lines.map((l) => l.rating).sort((a, b) => b - a));
    for (const u of upsets) {
      expect(u.chance).toBeLessThan(0.5);
      expect(ds.matches.find((m) => m.id === u.match)?.winnerId).toBe(u.winner);
    }
  });

  it('Osiągnięcia: each holder is counted once, at their best tier', () => {
    for (const m of achievementsView(model).medals) {
      expect(new Set(m.holders.map((h) => h.player)).size, m.id).toBe(m.holders.length);
      for (const h of m.holders) expect(h.value, m.id).toBeGreaterThanOrEqual(m.thresholds[h.tier]);
    }
  });

  it('a number on the page is the raw one rounded once', () => {
    // Meta: a hero's share of a part's drafts against the two parts before, counted from the rows.
    const share = seasonPeriods(model, format).list.filter((p) => p.perfs.length).map((p) => {
      const games = [...new Set(p.perfs.map((x) => x.game))];
      return (hero: number) => games.filter((g) => g.pb.some(([h]) => h === hero) || g.perfs.some((x) => x.heroId === hero)).length / games.length;
    });
    metaView(model, format).forEach((part, i) => {
      for (const [hero, now, change] of [...(part.up ?? []), ...(part.down ?? [])]) {
        const before = share.slice(Math.max(0, i - 2), i);
        const raw = share[i](hero) - before.reduce((sum, x) => sum + x(hero), 0) / before.length;
        expect([Math.round(now * 100), Math.round(Math.abs(change) * 100)], `${part.key} ${heroName(hero)}`).toEqual([Math.round(share[i](hero) * 100), Math.round(Math.abs(raw) * 100)]);
      }
    });
    // Ranking Elo and the odds drawn from it.
    const raw = eloNow(model);
    const { lines } = eloView(model, format, LINKS);
    for (const l of lines) expect(Math.round(l.rating), l.team).toBe(Math.round(raw.get(l.team)!));
    for (const a of lines) for (const b of lines) expect(Math.round(winProb(a.rating, b.rating) * 100)).toBe(Math.round(winProb(raw.get(a.team)!, raw.get(b.team)!) * 100));
    // Bliźniacy.
    const styles = new Map([...profiles(model, false)].map(([id, p]) => [id, SUBJECTS.map((s) => p[s.key] ?? 0.5)]));
    const view = twinsView(model);
    for (const id of styles.keys()) for (const x of nearest(view, id)) expect(Math.round(x.share * 100), `${id} ${x.id}`).toBe(Math.round(alike(styles.get(id)!, styles.get(x.id)!) * 100));
  });

  it('Przegląd says what the other pages say', () => {
    const o = overviewView(model, format, LINKS, new Map(), null);
    expect(o.ranks[0].rows.slice(0, 3)).toEqual(rankingsView(model)[0].rows.slice(0, 3));
    expect(o.elo.lines.map((l) => [l.team, l.rating])).toEqual(eloView(model, format, LINKS).lines.slice(0, o.elo.lines.length).map((l) => [l.team, l.rating]));
    const best = new Map(recordsView(model, LINKS).flatMap((g) => g.records).map((r) => [r.key, r.best.value]));
    for (const r of o.records) if (best.has(r.key)) expect(r.best.value, r.key).toBe(best.get(r.key));
    expect(o.achievements.total).toBe(achievementsView(model).medals.length * 3);
  });
});

describe('a season with nothing in it', () => {
  const empty = deriveModel({ ...load('pdl-s2'), matches: [], games: [], perfs: [] });
  it('has no rankings, no heroes and no past to show', () => {
    expect(rankingsView(empty)).toEqual([]);
    expect(pastView([{ name: 'x', model: empty }], null, heroName)).toBeNull();
    expect(pastView([], null, heroName)).toBeNull();
    expect(heroesView(empty).heroes).toEqual([]);
    expect(eloView(empty, 'swiss', LINKS).stops).toEqual([]);
  });
});

describe('before the first game, from earlier editions', () => {
  const [old, newer] = [deriveModel(load('wiosenna')), deriveModel(load('pdl-s2'))];
  it('shows the best single game of all editions, and what the newest left behind', () => {
    const view = pastView([{ name: 'PDL', model: newer }, { name: 'Wiosenna', model: old }], 'Mistrzowie', heroName)!;
    for (const r of view.records.filter((x) => x.key === 'kills')) {
      const most = Math.max(...[...rowsOf(load('wiosenna')), ...rowsOf(load('pdl-s2'))].map((x) => x.of('kills')));
      expect(r.text).toBe(String(most));
    }
    expect(view.last).toMatchObject({ name: 'PDL', champion: 'Mistrzowie', games: load('pdl-s2').games.length });
    expect(view.last.best).toHaveLength(5);
  });
});
