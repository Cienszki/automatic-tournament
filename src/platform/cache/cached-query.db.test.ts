// @vitest-environment node
// `cachedQuery` over a real database read: a change to the rows stays hidden until a tag the query
// carries is invalidated, through the same mapping commands use (tagsForChange).
import { asc, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { scoped, teams, tournaments } from '@/platform/db';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { insertPermissionWorld } from '@/platform/auth/testing';
import { tagsForChange } from './changes';
import { tournamentTags } from './tags';
import { fakeDataCache } from './testing';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertPermissionWorld(t.db);
});
afterAll(() => t.close());

function teamNames() {
  const cache = fakeDataCache();
  const read = cache.cachedQuery(
    async (tournamentId: string) => (await scoped(t.db, tournamentId).select({ name: teams.name }).from(teams).orderBy(asc(teams.name)))
      .map((row) => row.name),
    { name: 'test.team_names', tags: (tournamentId) => tournamentTags(tournamentId, 'teams') },
  );
  return { cache, read };
}

const rename = (tournamentId: string, id: string, name: string) => scoped(t.db, tournamentId).update(teams, { name }, eq(teams.id, id));

describe('cachedQuery with tag invalidation', () => {
  it('serves the cached rows until the teams tag of that tournament is invalidated', async () => {
    const { cache, read } = teamNames();
    expect(await read('t-one')).toEqual(['Drużyna A', 'Drużyna B']);
    await rename('t-one', 'team-a', 'Drużyna A2');
    expect(await read('t-one')).toEqual(['Drużyna A', 'Drużyna B']);
    cache.invalidate(tagsForChange('t-two', 'teams'));
    expect(await read('t-one')).toEqual(['Drużyna A', 'Drużyna B']);
    cache.invalidate(tagsForChange('t-one', 'results'));
    expect(await read('t-one')).toEqual(['Drużyna A', 'Drużyna B']);
    cache.invalidate(tagsForChange('t-one', 'teams'));
    expect(await read('t-one')).toEqual(['Drużyna A2', 'Drużyna B']);
    expect(cache.misses()).toBe(2);
    await rename('t-one', 'team-a', 'Drużyna A');
  });

  it('refreshes after a status change, which invalidates the whole tournament', async () => {
    const { cache, read } = teamNames();
    await read('t-two');
    await rename('t-two', 'team-x', 'Drużyna X2');
    await t.db.update(tournaments).set({ status: 'draft' }).where(eq(tournaments.id, 't-two'));
    cache.invalidate(tagsForChange('t-two', 'status'));
    expect(await read('t-two')).toEqual(['Drużyna X2']);
    await t.db.update(tournaments).set({ status: 'active' }).where(eq(tournaments.id, 't-two'));
    await rename('t-two', 'team-x', 'Drużyna X');
  });
});
