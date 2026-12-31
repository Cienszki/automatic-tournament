// `presentation.hero.logoFrame`: where the drawing of a tournament's main logo sits in its file. Files come
// with wide empty margins (half of PDL's picture is empty), and Start shows the logo as large as it can.
// Measured here once, from the pixels, for every tournament whose logo was not measured yet or has changed.
// The logo comes from our own uploads or from `public/`; one that cannot be read keeps its margins.

import { readFile } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { eq, inArray } from 'drizzle-orm';
import * as s from '@/platform/db/schema';
import type { PictureFrame, Presentation, Theme } from '@/platform/db/schema/json';
import type { Db } from '@/platform/db/types';
import { download, MOST_PIXELS } from './crests';
import type { Row } from './rows';

export type ReadFrame = (src: string) => Promise<PictureFrame>;
export interface FrameReport { written: number; problems: { tournamentId: string; reason: string }[] }

/** Fainter than this is a shadow running out, not the drawing (of 255). */
const FAINT = 12;
const PUBLIC = resolve(__dirname, '..', '..', 'public');

/** The part of a picture that is drawn on, as shares of its sides; all of it for one without empty margins. Pure. */
export function frameOf(src: string, alpha: ArrayLike<number>, width: number, height: number): PictureFrame {
  let [left, right, top, bottom] = [width, -1, height, -1];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (alpha[y * width + x] < FAINT) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  const share = (n: number, of: number) => Math.round((n / of) * 10_000) / 10_000;
  const whole = right < 0;
  return {
    src, ratio: Math.round((width / height) * 10_000) / 10_000,
    x: whole ? [0, 1] : [share(left, width), share(right + 1, width)], y: whole ? [0, 1] : [share(top, height), share(bottom + 1, height)],
  };
}

function local(src: string): Promise<Buffer> {
  const file = resolve(join(PUBLIC, src));
  if (!file.startsWith(PUBLIC + sep)) throw new Error('the logo is not in public/');
  return readFile(file);
}

export const readFrame: ReadFrame = async (src) => {
  const file = src.startsWith('/') ? await local(src) : await download(src);
  const { default: sharp } = await import('sharp');
  const { data, info } = await sharp(file, { limitInputPixels: MOST_PIXELS }).rotate().ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  return frameOf(src, data, info.width, info.height);
};

/**
 * The source knows nothing of the measurement, so a tournament's row takes over what the database holds for
 * the same logo: importing the same season again changes nothing, and nothing is measured twice.
 */
export async function keepLogoFrame(db: Db, row: Row): Promise<void> {
  const { theme, presentation } = row as { theme: Theme; presentation: Presentation };
  const [stored] = await db.select({ presentation: s.tournaments.presentation }).from(s.tournaments).where(eq(s.tournaments.id, row.id as string));
  const logoFrame = stored?.presentation.hero.logoFrame;
  if (!logoFrame || logoFrame.src !== theme.logos.main?.trim() || presentation.hero.logoFrame) return;
  row.presentation = { ...presentation, hero: { ...presentation.hero, logoFrame } };
}

export async function fillLogoFrames(db: Db, read: ReadFrame = readFrame, tournamentIds?: readonly string[]): Promise<FrameReport> {
  const { tournaments: t } = s;
  const rows = await db.select({ id: t.id, theme: t.theme, presentation: t.presentation }).from(t).where(tournamentIds ? inArray(t.id, [...tournamentIds]) : undefined).orderBy(t.id);
  const report: FrameReport = { written: 0, problems: [] };
  // Copies of a tournament share its logo.
  const known = new Map<string, Promise<PictureFrame>>();
  for (const { id, theme, presentation } of rows) {
    const src = theme.logos.main?.trim();
    if (!src || presentation.hero.logoFrame?.src === src) continue;
    if (!known.has(src)) known.set(src, read(src));
    try {
      const logoFrame = await known.get(src)!;
      await db.update(t).set({ presentation: { ...presentation, hero: { ...presentation.hero, logoFrame } } }).where(eq(t.id, id));
      report.written++;
    } catch (e) {
      report.problems.push({ tournamentId: id, reason: e instanceof Error ? e.message : String(e) });
    }
  }
  return report;
}
