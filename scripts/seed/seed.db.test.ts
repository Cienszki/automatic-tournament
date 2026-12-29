// @vitest-environment node
// The seed's rows pass the schema: the database accepts them (keys, checks, foreign keys), every
// JSON column parses with its zod schema, and the stage ranking rules parse with the formats
// feature. Then the facts pages and tests lean on: scores match games, players play for their own
// team, played matches lie in the past and upcoming ones in the future.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { parsePrizeRule } from '../../src/features/content';
import { parseRankingRules } from '../../src/features/formats';
import * as s from '../../src/platform/db/schema';
import { jsonColumnSchemas } from '../../src/platform/db/schema/json';
import { createTestDb, type TestDb } from '../../src/platform/db/testing';
import { buildSeed, FACTS, insertWorld, PREVIOUS_EDITION, removeTournaments, SEED_SERIES_ID, SEED_TOURNAMENTS, type SeedWorld } from './index';

const NOW = new Date('2026-11-20T12:00:00.000Z');

describe('the default seed', () => {
  let t: TestDb;
  let world: SeedWorld;
  beforeAll(async () => {
    t = await createTestDb();
    world = buildSeed({ now: NOW });
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('has the four tournaments, one per format, and no facts', () => {
    expect(world.tournaments.map((x) => x.id)).toEqual(SEED_TOURNAMENTS.filter((x) => !x.optional).map((x) => x.id));
    expect(world.facts).toEqual([]);
  });

  it('is the same every time for the same options', () => {
    expect(JSON.stringify(buildSeed({ now: NOW }))).toBe(JSON.stringify(world));
  });

  it('writes rows whose JSON columns parse with their schemas', async () => {
    const check = (column: keyof typeof jsonColumnSchemas, value: unknown) => {
      const result = jsonColumnSchemas[column].safeParse(value);
      if (!result.success) throw new Error(`${column}: ${result.error.message}`);
    };
    for (const row of await t.db.select().from(s.tournaments)) {
      check('app.tournaments.theme', row.theme);
      check('app.tournaments.presentation', row.presentation);
      check('app.tournaments.settings', row.settings);
      check('app.tournaments.features', row.features);
    }
    for (const row of await t.db.select().from(s.stages)) {
      check('app.stages.settings', row.settings);
      check('app.stages.state', row.state);
      check('app.stages.advancement', row.advancement);
      if (row.kind === 'bracket') expect(row.ranking).toBeNull();
      else expect(() => parseRankingRules(row.ranking)).not.toThrow();
    }
    for (const row of await t.db.select().from(s.groups)) check('app.groups.settings', row.settings);
    for (const row of await t.db.select().from(s.games)) check('app.games.picks_bans', row.picksBans);
    for (const row of await t.db.select().from(s.performances)) check('app.performances.extra', row.extra);
  });

  it('gives every completed match its games, a score that matches them, and a winner', async () => {
    const games = await t.db.select().from(s.games);
    for (const m of world.matches.filter((x) => x.status === 'completed')) {
      const own = games.filter((g) => g.matchId === m.id);
      expect(own.length).toBe((m.scoreA ?? 0) + (m.scoreB ?? 0));
      expect(own.length).toBeLessThanOrEqual(m.bestOf ?? 3);
      const winsA = own.filter((g) => g.radiantWin === (g.radiantTeamId === m.teamAId)).length;
      expect(winsA).toBe(m.scoreA);
      if (m.bestOf !== 2) expect(m.winnerTeamId).toBe(winsA > (m.scoreB ?? 0) ? m.teamAId : m.teamBId);
    }
    expect(world.matches.filter((x) => x.status !== 'completed').every((m) => !world.games.some((g) => g.matchId === m.id))).toBe(true);
  });

  it('puts five players of each side in every game, on ten different heroes', () => {
    const members = new Map(world.teamMembers.map((m) => [`${m.teamId}:${m.steamId64}`, m]));
    for (const g of world.games) {
      const lines = world.performances.filter((p) => p.gameId === g.id && p.tournamentId === g.tournamentId);
      expect(lines.length).toBe(10);
      expect(new Set(lines.map((p) => p.heroId)).size).toBe(10);
      for (const p of lines) expect(members.has(`${p.teamId}:${p.steamId64}`)).toBe(true);
      expect(lines.filter((p) => p.teamId === g.radiantTeamId).length).toBe(5);
    }
  });

  it('places played matches before now and upcoming ones after it', () => {
    for (const m of world.matches) {
      if (!m.scheduledAt) continue;
      if (m.status === 'completed' || m.status === 'live') expect(m.scheduledAt.getTime()).toBeLessThan(NOW.getTime());
      else expect(m.scheduledAt.getTime()).toBeGreaterThan(NOW.getTime());
    }
  });

  it('fills the playoff bracket from the group places and moves winners on', () => {
    const bracket = world.matches.filter((m) => m.tournamentId === 'seed-grupy' && m.stageId === 'playoffs');
    expect(bracket.map((m) => m.code)).toEqual(['R1M1', 'R1M2', 'F']);
    const final = bracket.find((m) => m.code === 'F')!;
    const semis = bracket.filter((m) => m.round === 1);
    expect([final.teamAId, final.teamBId]).toEqual(semis.map((m) => m.winnerTeamId));
  });

  it('pairs no Swiss rematch', () => {
    const swiss = world.matches.filter((m) => m.tournamentId === 'seed-swiss');
    const pairs = swiss.map((m) => [m.teamAId, m.teamBId].sort().join('|'));
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it('can be replaced: removing the seed tournaments and writing them again', async () => {
    await removeTournaments(t.db, world.tournaments.map((x) => x.id));
    expect(await t.db.select().from(s.matches)).toEqual([]);
    await insertWorld(t.db, world);
    const rows = await t.db.select({ id: s.matches.id }).from(s.matches).where(eq(s.matches.tournamentId, 'seed-liga'));
    expect(rows.length).toBe(world.matches.filter((m) => m.tournamentId === 'seed-liga').length);
  });
});

describe('every phase of every seed tournament', () => {
  // One database for the lot, emptied between cases: a database per case made this file heavy
  // enough to slow the other database tests running beside it.
  let t: TestDb;
  beforeAll(async () => { t = await createTestDb(); });
  afterAll(() => t.close());

  for (const entry of SEED_TOURNAMENTS) {
    for (const phase of entry.phases) {
      it(`${entry.id} at ${phase} is accepted by the database`, async () => {
        const world = buildSeed({ now: NOW, only: [entry.id], phases: { [entry.id]: phase } });
        await removeTournaments(t.db, [entry.id]);
        await insertWorld(t.db, world);
        const [row] = await t.db.select().from(s.tournaments).where(eq(s.tournaments.id, entry.id));
        expect(row.status).toBe(phase === 'registration' ? 'registration' : phase === 'finished' ? 'completed' : 'active');
        const played = world.matches.filter((m) => m.status === 'completed').length;
        if (phase === 'registration' || phase === 'draw') expect(world.matches).toEqual([]);
        else expect(played).toBeGreaterThan(0);
        if (phase === 'draw') {
          expect(world.groupTeams).toEqual([]);
          expect(world.teams.every((x) => x.status === 'verified')).toBe(true);
          expect(row.settings.registration.enabled).toBe(false);
        }
        if (phase === 'finished') expect(played).toBe(world.matches.length);
        const live = world.matches.filter((m) => m.status === 'live');
        if (phase !== 'matchday') expect(live).toEqual([]);
        else {
          // One match in progress with a game won, the next under way; others that day before and after it.
          expect(live).toHaveLength(1);
          const games = world.games.filter((g) => g.matchId === live[0].id);
          expect(games.length).toBe((live[0].scoreA ?? 0) + (live[0].scoreB ?? 0));
          expect(games.length).toBeGreaterThanOrEqual(1);
          expect(live[0].winnerTeamId ?? null).toBeNull();
          const today = world.matches.filter((m) => m.scheduledAt && Math.abs(m.scheduledAt.getTime() - NOW.getTime()) < 12 * 3_600_000);
          expect(today.some((m) => m.status === 'completed')).toBe(true);
          expect(today.some((m) => m.status === 'scheduled' && m.scheduledAt! > NOW)).toBe(today.length >= 3);
        }
      });
    }
  }

  it('refuses a phase a format does not have', () => {
    expect(() => buildSeed({ now: NOW, phases: { 'seed-liga': 'playoffs' } })).toThrow(/no phase "playoffs"/);
    expect(() => buildSeed({ now: NOW, only: ['seed-x'] })).toThrow(/Unknown seed tournament/);
  });
});

describe('every tournament with every fact (db:seed by default)', () => {
  let t: TestDb;
  let world: SeedWorld;
  beforeAll(async () => {
    t = await createTestDb();
    world = buildSeed({ now: NOW, all: true, facts: FACTS });
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());
  const of = (id: string) => world.matches.filter((m) => m.tournamentId === id);

  it('places every fact and says where', () => {
    expect(world.facts.map((f) => f.fact).sort()).toEqual([...FACTS].sort());
    expect(world.facts.filter((f) => f.where.startsWith('not placed'))).toEqual([]);
    expect(world.tournaments.map((x) => x.id)).toEqual([...SEED_TOURNAMENTS.map((x) => x.id), PREVIOUS_EDITION.id]);
    expect(JSON.stringify(buildSeed({ now: NOW, all: true, facts: FACTS }))).toBe(JSON.stringify(world));
  });

  it('writes rows the database and the JSON schemas accept', async () => {
    for (const row of await t.db.select().from(s.tournaments)) {
      for (const column of ['theme', 'presentation', 'settings', 'features'] as const) {
        const result = jsonColumnSchemas[`app.tournaments.${column}`].safeParse(row[column]);
        if (!result.success) throw new Error(`${row.id} ${column}: ${result.error.message}`);
      }
    }
    for (const row of await t.db.select().from(s.stages)) expect(jsonColumnSchemas['app.stages.state'].safeParse(row.state).success).toBe(true);
    for (const row of await t.db.select().from(s.matches)) expect(jsonColumnSchemas['app.matches.draft_penalties'].safeParse(row.draftPenalties).success).toBe(true);
  });

  it('has a proposed new time, an undated match with a deadline, and stand-ins', async () => {
    const [request] = await t.db.select().from(s.rescheduleRequests);
    expect(request).toMatchObject({ status: 'pending' });
    expect(world.matches.find((m) => m.id === request.matchId)).toMatchObject({ scheduleState: 'proposed' });
    const undated = world.matches.filter((m) => m.status === 'scheduled' && m.scheduledAt === null);
    expect(undated.length).toBeGreaterThan(0);
    expect(undated.every((m) => m.deadlineAt instanceof Date)).toBe(true);
    const standins = await t.db.select().from(s.standinRequests);
    expect(standins.map((r) => [r.status, r.gameNumbers])).toEqual(expect.arrayContaining([['approved', [2]], ['pending', []]]));
    const approved = standins.find((r) => r.status === 'approved')!;
    const game2 = world.games.find((g) => g.matchId === approved.matchId && g.number === 2)!;
    expect(world.performances.some((p) => p.gameId === game2.id && p.steamId64 === approved.standinSteamId64)).toBe(true);
  });

  it('has tiebreak, showmatch, rematch with the match it replays, and a walkover', () => {
    const kinds = new Set(world.matches.map((m) => m.kind ?? 'regular'));
    expect([...kinds].sort()).toEqual(['regular', 'rematch', 'showmatch', 'tiebreak']);
    const tiebreak = world.matches.find((m) => m.kind === 'tiebreak')!;
    expect(world.stages.find((x) => x.tournamentId === tiebreak.tournamentId && x.id === tiebreak.stageId)!.state!.tieDecisions[0].tieRef).toBe(tiebreak.tieRef);
    const rematch = world.matches.find((m) => m.kind === 'rematch')!;
    expect(world.matches.find((m) => m.id === rematch.replacesMatchId)).toMatchObject({ status: 'completed' });
    const walkover = world.matches.find((m) => m.forfeitScope === 'series')!;
    const games = world.games.filter((g) => g.matchId === walkover.id);
    expect(games.every((g) => g.isForfeit && g.dotaMatchId === null)).toBe(true);
    expect(world.performances.some((p) => games.some((g) => g.id === p.gameId))).toBe(false);
  });

  it('has casters on matches, draft penalties and full sign-ups', async () => {
    const casters = await t.db.select().from(s.matchCasters);
    expect(casters.filter((c) => c.isMain).length).toBeGreaterThanOrEqual(2);
    const live = world.matches.find((m) => m.status === 'live')!;
    expect(casters.some((c) => c.matchId === live.id)).toBe(true);
    expect(world.matches.filter((m) => m.draftPenalties?.length)).toHaveLength(1);
    const lan = world.tournaments.find((x) => x.id === 'seed-lan')!;
    expect(lan.settings!.registration.maxTeams).toBe(world.teams.filter((x) => x.tournamentId === 'seed-lan').length);
  });

  it('has a LAN bracket with no teams yet, prizes on and off, Pick\'em, Fantasy and the card game, and a previous edition', async () => {
    const bracket = of('seed-lan').filter((m) => m.stageId === 'lan');
    expect(bracket).toHaveLength(3);
    expect(bracket.every((m) => !m.teamAId && !m.teamBId && m.status === 'scheduled')).toBe(true);
    const features = (id: string) => world.tournaments.find((x) => x.id === id)!.features!;
    expect([features('seed-grupy').prizes.enabled, features('seed-liga').prizes.enabled]).toEqual([true, false]);
    const prizes = await t.db.select().from(s.prizes);
    expect(new Set(prizes.map((p) => parsePrizeRule(p.rule)?.kind))).toEqual(new Set(['place', 'final-mvp', 'statistic', 'hand']));
    expect(prizes.filter((p) => !p.visible)).toHaveLength(1);
    expect([features('seed-grupy').pickem.enabled, features('seed-liga').fantasy.enabled, features('seed-lan').cards.enabled]).toEqual([true, true, true]);
    const series = world.tournaments.filter((x) => x.seriesId === SEED_SERIES_ID).map((x) => x.id);
    expect(series).toEqual(['seed-liga', PREVIOUS_EDITION.id]);
    expect(of(PREVIOUS_EDITION.id).every((m) => m.status === 'completed')).toBe(true);
  });

  it('keeps the four tournaments as they were when no facts and no fifth tournament are asked for', () => {
    expect(JSON.stringify(buildSeed({ now: NOW, facts: [] }))).toBe(JSON.stringify(buildSeed({ now: NOW })));
    expect(() => buildSeed({ now: NOW, facts: ['nope'] })).toThrow(/Unknown fact/);
  });
});
