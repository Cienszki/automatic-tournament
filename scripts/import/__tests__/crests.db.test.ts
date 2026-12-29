// @vitest-environment node
// Filling `teams.crest`: only what is missing or describes an earlier logo, one read per logo, and a
// logo that cannot be read is reported and left out. The import itself never touches the column.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import * as s from '@/platform/db/schema';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { insertGlobals, insertTournament } from '@/platform/db/__tests__/rows';
import { fillCrests, type ReadCrest } from '../crests';
import { upsertRows } from '../write';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertGlobals(t.db);
  await insertTournament(t.db, 't-a');
  await insertTournament(t.db, 't-b');
}, 60_000);
afterAll(() => t.close());

const set = (tournamentId: string, id: string, values: Partial<typeof s.teams.$inferInsert>) =>
  t.db.update(s.teams).set(values).where(and(eq(s.teams.tournamentId, tournamentId), eq(s.teams.id, id)));
const crestOf = async (tournamentId: string, id: string) =>
  (await t.db.select({ crest: s.teams.crest }).from(s.teams).where(and(eq(s.teams.tournamentId, tournamentId), eq(s.teams.id, id))))[0].crest;

beforeEach(async () => {
  for (const id of ['t-a', 't-b']) for (const team of ['team-1', 'team-2']) await set(id, team, { logoUrl: null, crest: null });
});

const read = () => vi.fn<ReadCrest>(async (logo) => {
  if (logo.includes('gone')) throw new Error('the logo answers 404');
  return { logo, ratio: 1 };
});

describe('fillCrests', () => {
  it('reads each logo once, and nothing for a team without one', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/one.png' });
    await set('t-b', 'team-1', { logoUrl: 'https://x/one.png' });
    const reader = read();
    expect(await fillCrests(t.db, reader)).toEqual({ written: 2, problems: [] });
    expect(reader).toHaveBeenCalledTimes(1);
    expect(await crestOf('t-b', 'team-1')).toEqual({ logo: 'https://x/one.png', ratio: 1 });
    expect(await fillCrests(t.db, reader)).toEqual({ written: 0, problems: [] });
  });

  it('replaces the values of an earlier logo, only in the tournaments named', async () => {
    const old = { logo: 'https://x/old.png', ratio: 2 };
    await set('t-a', 'team-1', { logoUrl: 'https://x/new.png', crest: old });
    await set('t-b', 'team-1', { logoUrl: 'https://x/new.png', crest: old });
    expect((await fillCrests(t.db, read(), ['t-a'])).written).toBe(1);
    expect(await crestOf('t-a', 'team-1')).toEqual({ logo: 'https://x/new.png', ratio: 1 });
    expect(await crestOf('t-b', 'team-1')).toEqual(old);
  });

  it('reports a logo that cannot be read and goes on', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/gone.png' });
    await set('t-a', 'team-2', { logoUrl: 'https://x/two.png' });
    expect(await fillCrests(t.db, read())).toEqual({ written: 1, problems: [{ tournamentId: 't-a', teamId: 'team-1', reason: 'the logo answers 404' }] });
  });

  it('survives a second import of the team', async () => {
    const crest = { logo: 'https://x/one.png', ratio: 1 };
    await set('t-a', 'team-1', { logoUrl: crest.logo, crest });
    await upsertRows(t.db, { table: s.teams, mode: 'replace', rows: [{ tournamentId: 't-a', id: 'team-1', name: 'Renamed', logoUrl: crest.logo }] });
    expect(await crestOf('t-a', 'team-1')).toEqual(crest);
  });
});
