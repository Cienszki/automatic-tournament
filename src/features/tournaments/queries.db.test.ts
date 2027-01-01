// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { tournaments } from '@/platform/db';
import { aTournament, buildSeed, insertWorld } from '../../../scripts/seed';
import { EDITIONS, findPublicTournamentId, getTournamentShellRow, listEarlierEditions, listListedTournaments } from './queries';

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

describe('listEarlierEditions', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await insertPermissionWorld(t.db);
    const own = (id: string, startsAt: string | null, over = {}) => aTournament({ id, organizationId: 'org-1', startsAt: startsAt === null ? null : new Date(startsAt), ...over });
    await t.db.insert(tournaments).values([
      own('spring', '2026-03-01'), own('winter', '2026-01-01'), own('autumn', '2026-09-01'), own('next', '2027-01-01'),
      own('sketch', '2026-02-01', { status: 'draft' }), own('undated', null),
      aTournament({ id: 'elsewhere', organizationId: 'org-2', startsAt: new Date('2026-02-01') }),
    ]);
  });
  afterAll(() => t.close());

  it('names the organizer’s editions that started before, the newest first; no draft and nobody else’s', async () => {
    expect(await listEarlierEditions(t.db, 'autumn')).toEqual(['spring', 'winter']);
    expect(await listEarlierEditions(t.db, 'undated')).toEqual(['next', 'autumn', 'spring', 'winter']);
    expect(await listEarlierEditions(t.db, 'winter')).toEqual([]);
    expect(await listEarlierEditions(t.db, 'nope')).toEqual([]);
  });

  it('stops at the newest few, however long the organizer has been at it', async () => {
    const years = Array.from({ length: EDITIONS + 2 }, (_, i) => i);
    await t.db.insert(tournaments).values(years.map((i) => aTournament({ id: `old-${i}`, organizationId: 'org-1', startsAt: new Date(Date.UTC(2010 + i, 0, 1)) })));
    expect(await listEarlierEditions(t.db, 'winter')).toEqual(years.reverse().slice(0, EDITIONS).map((i) => `old-${i}`));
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
