// @vitest-environment node
// Filling `teams.crest`: only what is missing or describes an earlier logo, one read per logo, and a
// logo that cannot be read, or is not one of our uploads, is reported and left out. The import itself never touches the column.

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { and, eq } from 'drizzle-orm';
import * as s from '@/platform/db/schema';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { insertGlobals, insertTournament } from '@/platform/db/__tests__/rows';
import { fillCrests, readCrest, type ReadCrest } from '../crests';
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
  return { logo, ratio: 1, flag: false };
});

describe('fillCrests', () => {
  it('reads each logo once, and nothing for a team without one', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/one.png' });
    await set('t-b', 'team-1', { logoUrl: 'https://x/one.png' });
    const reader = read();
    expect(await fillCrests(t.db, reader)).toEqual({ written: 2, problems: [] });
    expect(reader).toHaveBeenCalledTimes(1);
    expect(await crestOf('t-b', 'team-1')).toEqual({ logo: 'https://x/one.png', ratio: 1, flag: false });
    expect(await fillCrests(t.db, reader)).toEqual({ written: 0, problems: [] });
  });

  it('replaces the values of an earlier logo, only in the tournaments named', async () => {
    const old = { logo: 'https://x/old.png', ratio: 2, flag: false };
    await set('t-a', 'team-1', { logoUrl: 'https://x/new.png', crest: old });
    await set('t-b', 'team-1', { logoUrl: 'https://x/new.png', crest: old });
    expect((await fillCrests(t.db, read(), ['t-a'])).written).toBe(1);
    expect(await crestOf('t-a', 'team-1')).toEqual({ logo: 'https://x/new.png', ratio: 1, flag: false });
    expect(await crestOf('t-b', 'team-1')).toEqual(old);
  });

  it('reports a logo that cannot be read and goes on', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/gone.png' });
    await set('t-a', 'team-2', { logoUrl: 'https://x/two.png' });
    expect(await fillCrests(t.db, read())).toEqual({ written: 1, problems: [{ tournamentId: 't-a', teamId: 'team-1', reason: 'the logo answers 404' }] });
  });

  it('reads a photo again that was read before flags were told apart, and no drawn logo', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/one.png', crest: { logo: 'https://x/one.png', ratio: 1 } });
    await set('t-a', 'team-2', { logoUrl: 'https://x/two.png', crest: { logo: 'https://x/two.png', ratio: 1, background: '#ffffff', x: [0, 1], y: [0, 1] } });
    const reader = read();
    expect((await fillCrests(t.db, reader)).written).toBe(1);
    expect(reader).toHaveBeenCalledExactlyOnceWith('https://x/one.png');
  });

  it('stores nothing the schema does not know: the colour goes into the page’s styles', async () => {
    await set('t-a', 'team-1', { logoUrl: 'https://x/one.png' });
    const report = await fillCrests(t.db, async (logo) => ({ logo, ratio: 1, flag: false, color: 'red;background:url(https://evil.example/x)' }));
    expect([report.written, report.problems.length]).toEqual([0, 1]);
    expect(await crestOf('t-a', 'team-1')).toBeNull();
  });

  it('survives a second import of the team', async () => {
    const crest = { logo: 'https://x/one.png', ratio: 1, flag: false };
    await set('t-a', 'team-1', { logoUrl: crest.logo, crest });
    await upsertRows(t.db, { table: s.teams, mode: 'replace', rows: [{ tournamentId: 't-a', id: 'team-1', name: 'Renamed', logoUrl: crest.logo }] });
    expect(await crestOf('t-a', 'team-1')).toEqual(crest);
  });
});

describe('readCrest', () => {
  const OURS = 'https://firebasestorage.googleapis.com/v0/b/old-site.firebasestorage.app/o/logo.png?alt=media';
  const answers = (...list: Response[]) => {
    const fetched = vi.fn(async () => list.shift()!);
    vi.stubGlobal('fetch', fetched);
    return fetched;
  };
  const moved = (to: string) => new Response(null, { status: 302, headers: { location: to } });
  const png = async () => {
    const { default: sharp } = await import('sharp');
    return new Response(new Uint8Array(await sharp({ create: { width: 120, height: 60, channels: 3, background: '#204080' } }).png().toBuffer()));
  };
  beforeEach(() => vi.stubEnv('NEXT_PUBLIC_UPLOAD_BUCKETS', 'old-site.firebasestorage.app'));
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('reads a logo of our buckets, over a redirect to another of their addresses too', async () => {
    const fetched = answers(moved(`${OURS}&v=2`), await png());
    expect(await readCrest(OURS)).toMatchObject({ logo: OURS, ratio: 2 });
    expect(fetched).toHaveBeenCalledTimes(2);
  });

  it('never asks another address: another bucket or host, http, this machine, or no address', async () => {
    const fetched = answers();
    for (const address of [OURS.replace('old-site', 'other'), OURS.replace('https', 'http'), 'https://evil.example/logo.png', 'http://127.0.0.1:9000/', 'file:///etc/passwd', 'logo.png']) {
      await expect(readCrest(address), address).rejects.toThrow('bucket of uploads');
    }
    expect(fetched).not.toHaveBeenCalled();
  });

  it('follows no redirect out of them, nor one without an end', async () => {
    const fetched = answers(moved('http://169.254.169.254/latest/meta-data'));
    await expect(readCrest(OURS)).rejects.toThrow('bucket of uploads');
    expect(fetched).toHaveBeenCalledTimes(1);
    answers(...Array.from({ length: 9 }, () => moved(OURS)));
    await expect(readCrest(OURS)).rejects.toThrow('too many times');
  });

  it('gives up on a file larger than a logo may be, whatever its size said', async () => {
    let sent = 0;
    const endless = new ReadableStream<Uint8Array>({ pull(c) { sent += 1_000_000; c.enqueue(new Uint8Array(1_000_000)); } });
    answers(new Response(endless, { headers: { 'content-length': '10' } }));
    await expect(readCrest(OURS)).rejects.toThrow('larger than');
    expect(sent).toBeLessThan(20_000_000);
  });

  it('reports a missing file', async () => {
    answers(new Response('gone', { status: 404 }));
    await expect(readCrest(OURS)).rejects.toThrow('the logo answers 404');
  });
});
