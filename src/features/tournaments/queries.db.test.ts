// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { aTournament, buildSeed, insertWorld } from '../../../scripts/seed';
import { findPublicTournamentId, getTournamentShellRow, listListedTournaments } from './queries';

describe('listListedTournaments', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    const world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z'), facts: ['prizes'] });
    world.tournaments.push(aTournament({ id: 'seed-szkic', status: 'draft' }));
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('lists every tournament but drafts, by slug, with what the sitemap needs', async () => {
    const rows = await listListedTournaments(t.db);
    expect(rows.map((r) => r.slug)).toEqual(['seed-grupy', 'seed-lan', 'seed-liga', 'seed-swiss']);
    expect(rows.find((r) => r.slug === 'seed-liga')).toMatchObject({ formatPreset: 'league', status: 'active' });
    expect(rows.find((r) => r.slug === 'seed-swiss')?.status).toBe('completed');
    expect(rows.find((r) => r.slug === 'seed-swiss')?.stages.map((s) => s.kind)).toContain('swiss');
    expect(rows[0].updatedAt).toBeInstanceOf(Date);
    expect(rows.filter((r) => r.prizesEnabled).map((r) => r.slug)).toEqual(['seed-grupy']);
  });
});

describe('findPublicTournamentId and getTournamentShellRow', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    const world = buildSeed({ now: new Date('2026-11-20T12:00:00.000Z') });
    world.tournaments.push(aTournament({ id: 'seed-szkic', status: 'draft' }));
    await insertWorld(t.db, world);
  });
  afterAll(() => t.close());

  it('finds a public tournament by its slug', async () => {
    expect(await findPublicTournamentId(t.db, 'seed-liga')).toBe('seed-liga');
  });

  it('does not find a draft or an unknown slug', async () => {
    expect(await findPublicTournamentId(t.db, 'seed-szkic')).toBeNull();
    expect(await findPublicTournamentId(t.db, 'nope')).toBeNull();
  });

  it('reads the shell a page needs, with the theme, as plain JSON', async () => {
    const shell = await getTournamentShellRow(t.db, 'seed-liga');
    expect(shell).toMatchObject({ id: 'seed-liga', slug: 'seed-liga', status: 'active', locale: 'pl', redirectToSlug: null });
    expect(shell?.theme.colors.primary).toMatch(/^#/);
    expect(JSON.parse(JSON.stringify(shell))).toEqual(shell);
    expect(await getTournamentShellRow(t.db, 'nope')).toBeNull();
  });

  it('carries the stages in order with their groups, without the Swiss rounds', async () => {
    const liga = await getTournamentShellRow(t.db, 'seed-liga');
    expect(liga?.stages.length).toBeGreaterThan(0);
    expect(liga?.stages[0].groups.map((g) => g.name).length).toBeGreaterThan(1);
    const swiss = await getTournamentShellRow(t.db, 'seed-swiss');
    const stage = swiss?.stages.find((s) => s.kind === 'swiss');
    expect(stage?.groups).toHaveLength(1);
    expect(stage?.state).not.toHaveProperty('rounds');
    expect(stage?.state).not.toHaveProperty('tieDecisions');
  });

  it('names the slug a tournament sends its visitors to', async () => {
    await t.client.query(`update app.tournaments set redirect_to_tournament_id = 'seed-swiss' where id = 'seed-liga'`);
    try {
      expect((await getTournamentShellRow(t.db, 'seed-liga'))?.redirectToSlug).toBe('seed-swiss');
    } finally {
      await t.client.query(`update app.tournaments set redirect_to_tournament_id = null where id = 'seed-liga'`);
    }
  });
});
