// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { fixtureModel, modelBefore } from '../testing/fixture-model';
import { metric } from './metrics';
import { radarHeroes } from './radar';
import { newestRecords, RECORD_METRICS } from './records';

describe.each(['pdl-s2', 'wiosenna'] as const)('the records of %s', (slug) => {
  const model = fixtureModel(slug);
  const all = newestRecords(model);

  it('hold the best single game of every statistic', () => {
    for (const key of RECORD_METRICS) {
      const m = metric(key);
      const values = model.perfs.filter((p) => p.player && (!m.parsedOnly || p.parsed)).map(m.get).filter(Number.isFinite);
      const best = Math.max(...values);
      const record = all.find((r) => r.key === key);
      expect(record?.text, key).toBe(best > 0 ? m.fmt(best) : undefined);
    }
    expect(all.find((r) => r.key === 'fastestWin')?.at).toBe(model.games.reduce((a, b) => (b.duration > 0 && b.duration < a.duration ? b : a)).start * 1000);
  });

  it('come newest first, each with its match, its opponent and a hero its holder played', () => {
    expect(all.map((r) => r.at)).toEqual(all.map((r) => r.at).sort((a, b) => b - a));
    expect(newestRecords(model, 3)).toEqual(all.slice(0, 3));
    for (const r of all) {
      const game = model.games.find((g) => g.id === r.gameId)!;
      const team = r.holder.kind === 'team' ? r.holder.id : r.holder.teamId;
      expect(game.matchId).toBe(r.matchId);
      expect([game.radiant, game.dire].sort()).toEqual([team, r.opponentId].sort());
      expect(game.perfs.some((p) => p.heroId === r.heroId && p.tid === team)).toBe(true);
    }
  });

  it('name the record they beat: the one that stood just before', () => {
    for (const r of all.slice(0, 4)) {
      const then = newestRecords(modelBefore(model, r.at / 1000)).find((x) => x.key === r.key);
      expect(r.beaten?.text ?? null, r.key).toBe(then?.text ?? null);
    }
  });
});

it('has no records before the first game', () => {
  expect(newestRecords(modelBefore(fixtureModel('pdl-s2'), 0))).toEqual([]);
});

describe('the radar', () => {
  const model = fixtureModel('pdl-s2');
  it('shows what the next opponent plays most', () => {
    const team = model.teams.find((t) => t.heroPicks.length >= 3)!;
    expect(radarHeroes(model, team.id)).toEqual(team.heroPicks.slice(0, 3).map((h) => h.heroId));
  });
  it('falls back on the heroes of the whole season', () => {
    const played = [...model.heroes].sort((a, b) => b.picks - a.picks);
    for (const id of [null, 'nobody']) expect(radarHeroes(model, id).every((h) => model.heroById.get(h)!.picks >= played[2].picks)).toBe(true);
  });
});
