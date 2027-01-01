// @vitest-environment node
// Measuring the tournaments' logos: only what is missing or describes an earlier logo, one read per logo,
// and a logo that cannot be read keeps its margins.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';
import { insertGlobals, insertTournament } from '@/platform/db/__tests__/rows';
import * as s from '@/platform/db/schema';
import { createTestDb, type TestDb } from '@/platform/db/testing';
import { fillLogoFrames, frameOf, readFrame, type ReadFrame } from '../logo-frames';

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
  await insertGlobals(t.db);
  await insertTournament(t.db, 't-a');
  await insertTournament(t.db, 't-b');
}, 60_000);
afterAll(() => t.close());

const row = async (id: string) => (await t.db.select().from(s.tournaments).where(eq(s.tournaments.id, id)))[0];
const setLogo = async (id: string, main: string | undefined) => {
  const { theme } = await row(id);
  await t.db.update(s.tournaments).set({ theme: { ...theme, logos: { ...theme.logos, main } } }).where(eq(s.tournaments.id, id));
};
const frame = (src: string) => ({ src, ratio: 2, x: [0.1, 0.9] as [number, number], y: [0.25, 0.75] as [number, number] });

it('finds the part of a picture that is drawn on', () => {
  // Four by two, drawn on in the two middle columns of the lower row; the faint point beside it is a shadow.
  expect(frameOf('a', [0, 0, 0, 0, 5, 255, 90, 0], 4, 2)).toEqual({ src: 'a', ratio: 2, x: [0.25, 0.75], y: [0.5, 1] });
  expect(frameOf('a', [0, 0], 2, 1)).toMatchObject({ x: [0, 1], y: [0, 1] });
});

it('measures each logo once, again only after it changed, and reports one it cannot read', async () => {
  const read = vi.fn<ReadFrame>(async (src) => { if (src.includes('gone')) throw new Error('the logo answers 404'); return frame(src); });
  await setLogo('t-a', '/one.png');
  await setLogo('t-b', '/one.png');
  expect(await fillLogoFrames(t.db, read)).toEqual({ written: 2, problems: [] });
  expect(read).toHaveBeenCalledTimes(1);
  expect((await row('t-a')).presentation.hero.logoFrame).toEqual(frame('/one.png'));
  expect(await fillLogoFrames(t.db, read)).toEqual({ written: 0, problems: [] });
  await setLogo('t-a', '/two.png');
  await setLogo('t-b', '/gone.png');
  expect(await fillLogoFrames(t.db, read)).toEqual({ written: 1, problems: [{ tournamentId: 't-b', reason: 'the logo answers 404' }] });
  expect((await row('t-a')).presentation.hero.logoFrame).toEqual(frame('/two.png'));
});

it("reads Letnia's logo from public/, and no file outside it", async () => {
  // The margins the approved prototype cut by hand, to a pixel.
  const { x, y } = await readFrame('/logos/letnia/letnia-logo-transparent.png');
  expect([x[0] * 1248, x[1] * 1248].map(Math.round)).toEqual([59, 1247].map((n) => expect.closeTo(n, -1)));
  expect([y[0] * 773, y[1] * 773].map(Math.round)).toEqual([105, 772].map((n) => expect.closeTo(n, -1)));
  await expect(readFrame('/../package.json')).rejects.toThrow('not in public/');
});
