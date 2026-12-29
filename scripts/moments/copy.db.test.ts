// @vitest-environment node
// Moment copies in a real database: a copy of a seed tournament is written, replaced and removed;
// the source and every other tournament stay byte for byte as they were; the tool refuses to write
// over, or remove, anything that is not its own copy.

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import * as s from '../../src/platform/db/schema';
import { createTestDb, type TestDb } from '../../src/platform/db/testing';
import { buildSeed, insertWorld } from '../seed';
import {
  COPY_ID_PREFIX, listCopies, planCopy, readRegistry, readTournament, REGISTRY_KEY, removeCopies, Refused, TOOL_USER_ID, writeCopy,
} from './copy';
import { liveMatches } from './cut';
import { SQL_NAMES } from './rows';

const SEED_NOW = new Date('2026-11-20T12:00:00.000Z');
const NOW = new Date('2026-12-21T18:00:00.000Z');

/** Every row of a tournament as PostgreSQL's own JSON text, in key order: equal only if byte-identical. */
async function dump(t: TestDb, tournamentId: string): Promise<string[]> {
  const out: string[] = [];
  for (const [key, table] of Object.entries(SQL_NAMES)) {
    const column = key === 'tournaments' ? 'id' : 'tournament_id';
    const { rows } = await t.client.query<{ j: string }>(
      `select row_to_json(x)::text as j from app.${table} x where ${column} = $1 order by row_to_json(x)::text`, [tournamentId],
    );
    out.push(`${table}:${rows.map((r) => r.j).join('\n')}`);
  }
  return out;
}

const copy = async (t: TestDb, slug: string, at: string, options: { now?: Date; copySlug?: string } = {}) => {
  const source = (await readTournament(t.db, { slug }))!;
  const plan = planCopy(source, at, { now: (options.now ?? NOW).getTime(), slug: options.copySlug });
  return { plan, result: await writeCopy(t.db, plan, source.tournament, options.now ?? NOW) };
};

describe('moment copies', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb();
    await insertWorld(t.db, buildSeed({ now: SEED_NOW, phases: { 'seed-grupy': 'finished', 'seed-liga': 'finished' } }));
  });
  afterAll(() => t.close());

  it('copies a tournament at a moment without touching the source or any other tournament', async () => {
    const before = await dump(t, 'seed-grupy');
    const other = await dump(t, 'seed-liga');
    const { plan, result } = await copy(t, 'seed-grupy', 'matchday');
    expect(result.replaced).toBe(false);
    expect(await dump(t, 'seed-grupy')).toEqual(before);
    expect(await dump(t, 'seed-liga')).toEqual(other);
    const written = (await readTournament(t.db, { slug: 'seed-grupy-matchday' }))!;
    expect(written.tournament).toMatchObject({ id: `${COPY_ID_PREFIX}seed-grupy-matchday`, createdBy: TOOL_USER_ID, visibility: 'active' });
    expect(liveMatches(written)).toHaveLength(1);
    expect(written.matches.length).toBe(plan.rows.matches.length);
    expect(written.games.length).toBe(plan.rows.games.length);
    expect((await readRegistry(t.db))[plan.id]).toMatchObject({ slug: 'seed-grupy-matchday', sourceSlug: 'seed-grupy', moment: 'matchday' });
  });

  it('replaces the copy when run again, to the same rows', async () => {
    const first = await dump(t, `${COPY_ID_PREFIX}seed-grupy-matchday`);
    const { result } = await copy(t, 'seed-grupy', 'matchday');
    expect(result.replaced).toBe(true);
    const again = await dump(t, `${COPY_ID_PREFIX}seed-grupy-matchday`);
    // created_at/updated_at of the rows come from the source, so the whole copy is the same.
    expect(again).toEqual(first);
    const ids = (await t.db.select({ id: s.tournaments.id }).from(s.tournaments)).map((r) => r.id).filter((id) => id.startsWith(COPY_ID_PREFIX));
    expect(ids).toEqual([`${COPY_ID_PREFIX}seed-grupy-matchday`]);
  });

  it('refuses to write over a tournament that is not a copy, and to copy a copy', async () => {
    const before = await dump(t, 'seed-liga');
    await expect(copy(t, 'seed-grupy', 'finished', { copySlug: 'seed-liga' })).rejects.toThrow(Refused);
    expect(await dump(t, 'seed-liga')).toEqual(before);
    await expect(copy(t, 'seed-grupy-matchday', 'finished')).rejects.toThrow(/is a moment copy itself/);
  });

  it('removes one copy, and nothing else', async () => {
    await copy(t, 'seed-liga', 'stage');
    const grupy = await dump(t, 'seed-grupy');
    const liga = await dump(t, 'seed-liga');
    const keep = await dump(t, `${COPY_ID_PREFIX}seed-liga-stage`);
    expect(await removeCopies(t.db, { slugs: ['seed-grupy-matchday'] })).toEqual(['seed-grupy-matchday']);
    expect(await readTournament(t.db, { slug: 'seed-grupy-matchday' })).toBeNull();
    expect(await t.db.select().from(s.matches).where(eq(s.matches.tournamentId, `${COPY_ID_PREFIX}seed-grupy-matchday`))).toEqual([]);
    expect(await dump(t, 'seed-grupy')).toEqual(grupy);
    expect(await dump(t, 'seed-liga')).toEqual(liga);
    expect(await dump(t, `${COPY_ID_PREFIX}seed-liga-stage`)).toEqual(keep);
    expect((await listCopies(t.db)).map((c) => c.slug)).toEqual(['seed-liga-stage']);
  });

  it('refuses to remove a tournament that is not a copy, even when the registry names it', async () => {
    const before = await dump(t, 'seed-liga');
    await expect(removeCopies(t.db, { slugs: ['seed-liga'] })).rejects.toThrow(/not a moment copy/);
    // A registry edited by hand to list a real tournament still removes nothing real.
    const registry = await readRegistry(t.db);
    await t.db.update(s.platformSettings).set({ value: { ...registry, 'seed-liga': { ...registry[`${COPY_ID_PREFIX}seed-liga-stage`], slug: 'seed-liga' } } as never })
      .where(eq(s.platformSettings.key, REGISTRY_KEY));
    await expect(removeCopies(t.db, { slugs: ['seed-liga'] })).rejects.toThrow(/not a moment copy/);
    expect(await removeCopies(t.db, { all: true })).toEqual(['seed-liga-stage']);
    expect(await dump(t, 'seed-liga')).toEqual(before);
    // A tournament made to look like a copy by its creator alone is not one either.
    await t.db.update(s.tournaments).set({ createdBy: TOOL_USER_ID }).where(eq(s.tournaments.id, 'seed-liga'));
    await expect(removeCopies(t.db, { slugs: ['seed-liga'] })).rejects.toThrow(/not a moment copy/);
    expect((await readTournament(t.db, { slug: 'seed-liga' }))).not.toBeNull();
    await t.db.update(s.tournaments).set({ createdBy: null }).where(eq(s.tournaments.id, 'seed-liga'));
  });

  it('removes every copy of one source', async () => {
    await copy(t, 'seed-grupy', 'stage');
    await copy(t, 'seed-grupy', 'finished');
    await copy(t, 'seed-liga', 'finished');
    expect(await removeCopies(t.db, { sourceSlug: 'seed-grupy' })).toEqual(['seed-grupy-finished', 'seed-grupy-stage']);
    expect((await listCopies(t.db)).map((c) => c.slug)).toEqual(['seed-liga-finished']);
  });

  it('keeps every match\'s address, and names by its round a bracket slot whose teams were not known yet', async () => {
    const source = (await readTournament(t.db, { slug: 'seed-grupy' }))!;
    const { plan } = await copy(t, 'seed-grupy', 'matchday');
    const before = new Map(source.matches.map((m) => [m.id, m]));
    const copied = (await readTournament(t.db, { slug: plan.slug }))!.matches;
    for (const m of copied) {
      if (m.teamAId && m.teamBId) expect(m.slug).toBe(before.get(m.id)!.slug);
      else expect(m.slug).toMatch(/^(semifinal-\d|final|third-place)$/);
    }
    expect(copied.some((m) => m.slug === 'final')).toBe(true);
  });

  it('keeps the bracket links of the source, and writes a tournament with more matches than one statement holds', async () => {
    const { plan } = await copy(t, 'seed-grupy', 'finished');
    const links = (rows: { id: string; nextWinnerMatchId: string | null; nextWinnerSlot: string | null }[]) =>
      rows.map((m) => [m.id, m.nextWinnerMatchId, m.nextWinnerSlot]).sort();
    const source = (await readTournament(t.db, { slug: 'seed-grupy' }))!;
    expect(links((await readTournament(t.db, { slug: plan.slug }))!.matches)).toEqual(links(source.matches));
    // 2,000 matches of 36 values each: far over 65,535 parameters in one statement.
    const big = buildSeed({ now: SEED_NOW, only: ['seed-swiss'], phases: { 'seed-swiss': 'mid-season' } });
    big.tournaments[0] = { ...big.tournaments[0], id: 'seed-big', slug: 'seed-big' };
    const retag = <R extends { tournamentId: string }>(r: R): R => ({ ...r, tournamentId: 'seed-big' });
    for (const key of ['tournamentMembers', 'stages', 'groups', 'teams', 'groupTeams', 'teamMembers', 'games', 'performances'] as const) {
      (big[key] as { tournamentId: string }[]) = (big[key] as { tournamentId: string }[]).map(retag);
    }
    const template = big.matches.find((m) => m.status === 'scheduled')!;
    big.matches = [...big.matches.map(retag), ...Array.from({ length: 2000 }, (_, i) => ({ ...retag(template), round: 1, id: `extra-${i}`, slug: `extra-${i}` }))];
    await insertWorld(t.db, big);
    const { plan: bigPlan } = await copy(t, 'seed-big', 'stage');
    const written = await t.db.select({ id: s.matches.id }).from(s.matches).where(eq(s.matches.tournamentId, bigPlan.id));
    expect(written.length).toBe(bigPlan.rows.matches.length);
    expect(written.length).toBeGreaterThan(2000);
  });
});
