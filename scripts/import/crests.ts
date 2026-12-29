// `teams.crest`: the colour of a team's logo and how the logo is drawn, for every team whose logo has
// none yet, or has the values of an earlier logo. The export holds only the logo's address, so the
// picture is fetched from there. A logo that cannot be read leaves the team without a crest: the site
// then draws it in a colour picked by the team's id.

import { and, eq, inArray, isNotNull, or, sql } from 'drizzle-orm';
import { crestOf } from '@/features/teams/domain/crest';
import * as s from '@/platform/db/schema';
import type { TeamCrest } from '@/platform/db/schema/json';
import type { Db } from '@/platform/db/types';

export type ReadCrest = (logoUrl: string) => Promise<TeamCrest>;

export interface CrestReport {
  written: number;
  problems: Array<{ tournamentId: string; teamId: string; reason: string }>;
}

/** Wide enough to measure a drawing to half a percent. */
const READ_WIDTH = 200;

/** Reads a logo over the network. sharp comes with Next, which resizes the site's images with it. */
export const readCrest: ReadCrest = async (logoUrl) => {
  const response = await fetch(logoUrl, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`the logo answers ${response.status}`);
  const { default: sharp } = await import('sharp');
  const image = sharp(Buffer.from(await response.arrayBuffer())).rotate();
  const { width, height, orientation = 1 } = await image.metadata();
  if (!width || !height) throw new Error('the logo has no size');
  // The size is the stored file's; from 5 on, its orientation says it lies on its side.
  const size = orientation >= 5 ? { width: height, height: width } : { width, height };
  const { data, info } = await image.resize(READ_WIDTH).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return crestOf(logoUrl, { width: info.width, height: info.height, data }, size);
};

/** Fills what is missing or out of date, in the tournaments named, or in all of them. */
export async function fillCrests(db: Db, read: ReadCrest = readCrest, tournamentIds?: readonly string[]): Promise<CrestReport> {
  const { teams } = s;
  const wanted = await db.select({ tournamentId: teams.tournamentId, teamId: teams.id, logoUrl: teams.logoUrl }).from(teams).where(and(
    isNotNull(teams.logoUrl),
    or(sql`${teams.crest} is null`, sql`${teams.crest}->>'logo' <> ${teams.logoUrl}`),
    tournamentIds ? inArray(teams.tournamentId, [...tournamentIds]) : undefined,
  )).orderBy(teams.tournamentId, teams.id);
  const report: CrestReport = { written: 0, problems: [] };
  // Copies of a tournament share their logos.
  const known = new Map<string, Promise<TeamCrest>>();
  for (const { tournamentId, teamId, logoUrl } of wanted) {
    if (!logoUrl) continue;
    if (!known.has(logoUrl)) known.set(logoUrl, read(logoUrl));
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
