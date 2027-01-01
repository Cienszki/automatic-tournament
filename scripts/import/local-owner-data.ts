// Writes the owner's prizes, sponsors and logos (owner-corrections.json, kinds `prizes` and `site`) into a
// local database that was imported before they were listed there, and into the season-moment copies of those
// tournaments. `npm run db:crests` afterwards measures a new logo.
// A new import writes them by itself. Safe to run twice.
//
//   npx tsx scripts/import/local-owner-data.ts                     the local PGlite folder (.local/pglite)
//   npx tsx scripts/import/local-owner-data.ts --database postgres://postgres:postgres@localhost:5432/postgres
//
// Only a database on this machine: a remote one is refused before connecting.

import { and, eq } from 'drizzle-orm';
import * as s from '../../src/platform/db/schema';
import type { Db } from '../../src/platform/db/types';
import { databaseUrlFrom, parseDbArgs } from '../db/args';
import { openDatabase, readEnvironment } from '../db/open';
import { assertMaySeed, describeTarget, parseDatabaseUrl } from '../db/target';
import { listCopies } from '../moments/copy';
import { correctedPrizes, correctedSite, OWNER_CORRECTIONS, type PrizesCorrection, type SiteCorrection } from './corrections';

async function writePrizes(db: Db, slug: string, c: PrizesCorrection): Promise<string | null> {
  const [tournament] = await db.select({ id: s.tournaments.id, features: s.tournaments.features, createdAt: s.tournaments.createdAt })
    .from(s.tournaments).where(eq(s.tournaments.slug, slug));
  if (!tournament) return null;
  const listed = correctedPrizes(c);
  await db.transaction(async (tx) => {
    for (const { id, ...prize } of listed) {
      const found = await tx.update(s.prizes).set(prize).where(and(eq(s.prizes.tournamentId, tournament.id), eq(s.prizes.id, id))).returning({ id: s.prizes.id });
      if (!found.length) await tx.insert(s.prizes).values({ tournamentId: tournament.id, id, ...prize, createdAt: tournament.createdAt, updatedAt: tournament.createdAt });
    }
    await tx.update(s.tournaments).set({ features: { ...tournament.features, prizes: { enabled: true } } }).where(eq(s.tournaments.id, tournament.id));
  });
  return `/${slug}: ${listed.length} prizes`;
}

async function writeSite(db: Db, slug: string, c: SiteCorrection): Promise<string | null> {
  const { tournaments: t } = s;
  const [found] = await db.select({ theme: t.theme, presentation: t.presentation }).from(t).where(eq(t.slug, slug));
  if (!found) return null;
  await db.update(t).set(correctedSite(c, found)).where(eq(t.slug, slug));
  return `/${slug}: ${Object.keys(c.set).join(', ')}`;
}

/** Every tournament of these corrections, and its copies. Returns one line for each it wrote. */
export async function writeLocalOwnerData(db: Db): Promise<string[]> {
  const copies = await listCopies(db);
  const done: string[] = [];
  for (const c of OWNER_CORRECTIONS) {
    if (c.kind !== 'prizes' && c.kind !== 'site') continue;
    const slugs = [c.tournament, ...copies.filter((x) => x.exists && x.entry?.sourceSlug === c.tournament).map((x) => x.slug)];
    for (const slug of slugs) done.push((await (c.kind === 'prizes' ? writePrizes(db, slug, c) : writeSite(db, slug, c))) ?? `/${slug}: not in this database`);
  }
  return done;
}

async function main() {
  const args = parseDbArgs(process.argv.slice(2));
  const target = parseDatabaseUrl(databaseUrlFrom(args));
  if (target.kind === 'postgres' && !target.local) throw new Error(`Refusing a ${describeTarget(target)}: this script is for local databases.`);
  const open = await openDatabase(target);
  try {
    await open.migrate();
    assertMaySeed(target, {}, await readEnvironment(open.db));
    for (const line of await writeLocalOwnerData(open.db)) console.log(line);
  } finally {
    await open.close();
  }
}

if (require.main === module) {
  main().catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
