// `teams.crest`: the colour of a team's logo and how the logo is drawn, for every team whose logo has
// none yet, or has the values of an earlier logo. The export holds only the logo's address, so the
// picture is fetched from there: only from the buckets of uploads (NEXT_PUBLIC_UPLOAD_BUCKETS), since
// the address is whatever a team once wrote. A logo that cannot be read leaves the team without a
// crest: the site then draws it in a colour picked by the team's id.

import { and, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { crestOf } from '@/features/teams/domain/crest';
import * as s from '@/platform/db/schema';
import { teamCrestSchema, type TeamCrest } from '@/platform/db/schema/json';
import type { Db } from '@/platform/db/types';
import { isUploadAddress } from '@/platform/origins/config.mjs';

export type ReadCrest = (logoUrl: string) => Promise<TeamCrest>;

export interface CrestReport {
  written: number;
  problems: Array<{ tournamentId: string; teamId: string; reason: string }>;
}

/** Wide enough to measure a drawing to half a percent. */
const READ_WIDTH = 200;

/** The largest logos of the old site have 3.3 MB and 50.4 million pixels. */
const MOST_BYTES = 10_000_000;
export const MOST_PIXELS = 100_000_000;
const MOST_REDIRECTS = 3;

function allowed(address: string): string {
  if (!URL.canParse(address) || !isUploadAddress(address, process.env)) throw new Error('the logo is not in a bucket of uploads (NEXT_PUBLIC_UPLOAD_BUCKETS names them)');
  return address;
}

/** The file at an address of our uploads, over https; a redirect may lead only to another of them. */
export async function download(logoUrl: string): Promise<Buffer> {
  const signal = AbortSignal.timeout(30_000);
  let address = allowed(logoUrl);
  for (let hop = 0; ; hop++) {
    const response = await fetch(address, { signal, redirect: 'manual' });
    const to = response.status >= 300 && response.status < 400 ? response.headers.get('location') : null;
    if (to === null) return bodyOf(response);
    if (hop === MOST_REDIRECTS) throw new Error('the logo redirects too many times');
    address = allowed(new URL(to, address).href);
  }
}

/** The body, given up as soon as it is larger than a logo may be, whatever its header said. */
async function bodyOf(response: Response): Promise<Buffer> {
  if (!response.ok || !response.body) throw new Error(`the logo answers ${response.status}`);
  const parts: Uint8Array[] = [];
  let size = 0;
  for await (const part of response.body as unknown as AsyncIterable<Uint8Array>) {
    size += part.byteLength;
    if (size > MOST_BYTES) throw new Error(`the logo is larger than ${MOST_BYTES} bytes`);
    parts.push(part);
  }
  return Buffer.concat(parts);
}

/** Reads a logo over the network. sharp comes with Next, which resizes the site's images with it. */
export const readCrest: ReadCrest = async (logoUrl) => {
  const file = await download(logoUrl);
  const { default: sharp } = await import('sharp');
  const image = sharp(file, { limitInputPixels: MOST_PIXELS }).rotate();
  const { width, height, orientation = 1 } = await image.metadata();
  if (!width || !height) throw new Error('the logo has no size');
  // The size is the stored file's; from 5 on, its orientation says it lies on its side.
  const size = orientation >= 5 ? { width: height, height: width } : { width, height };
  const { data, info } = await image.resize(READ_WIDTH).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return crestOf(logoUrl, { width: info.width, height: info.height, data }, size);
};

/**
 * Nothing stored, or the values of another logo, or of a logo without a background read before `flag`
 * was: a crest has one of the two.
 */
const stale = sql`(${s.teams.crest} is null or ${s.teams.crest}->>'logo' <> ${s.teams.logoUrl} or (${s.teams.crest}->'background' is null and ${s.teams.crest}->'flag' is null))`;

/** Fills what is missing or out of date, in the tournaments named, or in all of them. */
export async function fillCrests(db: Db, read: ReadCrest = readCrest, tournamentIds?: readonly string[]): Promise<CrestReport> {
  const { teams } = s;
  const wanted = await db.select({ tournamentId: teams.tournamentId, teamId: teams.id, logoUrl: teams.logoUrl }).from(teams).where(and(
    isNotNull(teams.logoUrl),
    stale,
    tournamentIds ? inArray(teams.tournamentId, [...tournamentIds]) : undefined,
  )).orderBy(teams.tournamentId, teams.id);
  const report: CrestReport = { written: 0, problems: [] };
  // Copies of a tournament share their logos.
  const known = new Map<string, Promise<TeamCrest>>();
  for (const { tournamentId, teamId, logoUrl } of wanted) {
    if (!logoUrl) continue;
    if (!known.has(logoUrl)) known.set(logoUrl, read(logoUrl).then((crest) => teamCrestSchema.parse(crest)));
    const crest = await known.get(logoUrl)!.catch((e: unknown) => {
      report.problems.push({ tournamentId, teamId, reason: e instanceof Error ? e.message : String(e) });
      return null;
    });
    if (!crest) continue;
    await db.update(teams).set({ crest }).where(and(eq(teams.tournamentId, tournamentId), eq(teams.id, teamId)));
    report.written++;
  }
  return report;
}
