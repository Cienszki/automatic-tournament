// Making, listing and removing moment copies in a database.
//
// A copy is marked three ways, and the tool treats a tournament as its own only when all three
// agree:
//   1. its id is `moment-<copy slug>`;
//   2. its `created_by` is the tool's own user, `dev-moment-tool` (written by the tool, never a
//      Firebase account: those ids are 28 characters of letters and digits);
//   3. the registry row `dev.moment_copies` in `app.platform_settings` lists it with that slug.
// Writing over an existing slug and removing refuse anything that is not such a copy, and every
// delete statement repeats the first two conditions in its WHERE clause. The source tournament is
// only ever read.

import { and, eq, inArray, like } from 'drizzle-orm';
import * as s from '../../src/platform/db/schema';
import type { Db } from '../../src/platform/db/types';
import { cutAt, liveMatches } from './cut';
import { momentAtDate, momentOf, isMomentName, type Moment } from './moments';
import { TABLE_ORDER, TABLES, emptyRows, type TableKey, type TournamentRows } from './rows';
import { shiftFor, shiftRows } from './shift';
import { buildStory } from './story';

export const COPY_ID_PREFIX = 'moment-';
export const TOOL_USER_ID = 'dev-moment-tool';
export const REGISTRY_KEY = 'dev.moment_copies';

export interface RegistryEntry {
  slug: string;
  sourceId: string;
  sourceSlug: string;
  moment: string;
  /** The moment in the source's time. */
  at: string;
  /** When the copy was made; its moment is this time. */
  madeAt: string;
}
export type Registry = Record<string, RegistryEntry>;

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;

export class Refused extends Error {}

export function copySlug(sourceSlug: string, moment: Moment): string {
  const tail = moment.name === 'date'
    ? `at-${new Date(moment.at).toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-').toLowerCase()}`
    : moment.name;
  return `${sourceSlug}-${tail}`;
}

export const copyId = (slug: string) => `${COPY_ID_PREFIX}${slug}`;

/** Whether a tournament row is one of the tool's copies, by all three marks. */
export function isCopy(row: { id: string; slug: string; createdBy: string | null }, registry: Registry): boolean {
  return row.id.startsWith(COPY_ID_PREFIX) && row.createdBy === TOOL_USER_ID && registry[row.id]?.slug === row.slug;
}

/** Gives every row the copy's tournament id, and the tournament its slug and marks. */
export function retarget(rows: TournamentRows, id: string, slug: string): TournamentRows {
  const out = emptyRows({
    ...rows.tournament, id, slug, createdBy: TOOL_USER_ID, previewToken: null, seriesId: null, redirectToTournamentId: null, visibility: 'active',
  });
  for (const key of TABLE_ORDER) (out[key] as unknown[]) = (rows[key] as { tournamentId: string }[]).map((r) => ({ ...r, tournamentId: id }));
  return out;
}

export interface Plan {
  moment: Moment;
  slug: string;
  id: string;
  /** How far the copy's times moved. */
  delta: number;
  rows: TournamentRows;
}

/** The copy of `source` at `at` (a moment's name or a date), as rows ready to write. Pure. */
export function planCopy(source: TournamentRows, at: string, options: { now: number; slug?: string }): Plan {
  if (source.tournament.id.startsWith(COPY_ID_PREFIX) || source.tournament.createdBy === TOOL_USER_ID) {
    throw new Refused(`/${source.tournament.slug} is a moment copy itself; copy the tournament it was made from`);
  }
  const story = buildStory(source);
  const moment = isMomentName(at) ? momentOf(source, story, at) : momentAtDate(at);
  const slug = options.slug ?? copySlug(source.tournament.slug, moment);
  if (!SLUG.test(slug)) throw new Refused(`"${slug}" is not a valid slug (a-z, 0-9 and -, at most 63 characters)`);
  const cut = cutAt({ rows: source, story, at: moment.at });
  if (moment.name === 'matchday') {
    const live = liveMatches(cut);
    if (live.length !== 1 || live[0].id !== moment.live?.matchId || (live[0].scoreA ?? 0) + (live[0].scoreB ?? 0) < 1) {
      throw new Error(`internal: the match day of ${source.tournament.slug} does not have exactly one live match with a game won`);
    }
  }
  const delta = shiftFor(story, moment.at, options.now);
  return { moment, slug, id: copyId(slug), delta, rows: retarget(shiftRows(cut, delta), copyId(slug), slug) };
}

// -- The database ---------------------------------------------------------------------------------

export async function readRegistry(db: Db): Promise<Registry> {
  const [row] = await db.select().from(s.platformSettings).where(eq(s.platformSettings.key, REGISTRY_KEY));
  const value = row?.value;
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as unknown as Registry) : {};
}

async function writeRegistry(db: Db, registry: Registry): Promise<void> {
  const value = registry as unknown as Record<string, never>;
  await db.insert(s.platformSettings).values({ key: REGISTRY_KEY, value })
    .onConflictDoUpdate({ target: s.platformSettings.key, set: { value, updatedAt: new Date() } });
}

/** Every row of one tournament. Only reads. */
export async function readTournament(db: Db, by: { slug: string } | { id: string }): Promise<TournamentRows | null> {
  const [tournament] = await db.select().from(s.tournaments)
    .where('slug' in by ? eq(s.tournaments.slug, by.slug) : eq(s.tournaments.id, by.id));
  if (!tournament) return null;
  const rows = emptyRows(tournament);
  for (const key of TABLE_ORDER) {
    const table = TABLES[key] as typeof s.games;
    (rows[key] as unknown[]) = await db.select().from(table).where(eq(table.tournamentId, tournament.id));
  }
  return rows;
}

const CHUNK = 500;

async function insertRows(db: Db, key: TableKey, rows: unknown[]): Promise<void> {
  if (!rows.length) return;
  const table = TABLES[key] as typeof s.games;
  // Matches and rule paragraphs point at each other; a foreign key is checked at the end of the
  // statement that writes it, so they go in one statement each.
  const chunk = key === 'matches' || key === 'ruleParagraphs' ? rows.length : CHUNK;
  for (let i = 0; i < rows.length; i += chunk) await db.insert(table).values(rows.slice(i, i + chunk) as never);
}

/** Deletes copies by id. Each must be a copy by all three marks; the statement checks two of them again. */
async function deleteCopies(tx: Db, ids: string[], registry: Registry): Promise<void> {
  if (!ids.length) return;
  const found = await tx.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
    .from(s.tournaments).where(inArray(s.tournaments.id, ids));
  const foreign = found.filter((row) => !isCopy(row, registry));
  if (foreign.length) throw new Refused(`refusing to remove ${foreign.map((r) => `/${r.slug}`).join(', ')}: not a moment copy`);
  await tx.delete(s.tournaments).where(and(
    inArray(s.tournaments.id, found.map((r) => r.id)), eq(s.tournaments.createdBy, TOOL_USER_ID), like(s.tournaments.id, `${COPY_ID_PREFIX}%`),
  ));
}

export interface WriteResult { replaced: boolean }

/**
 * Writes a planned copy in one transaction, replacing an earlier copy at the same slug. Refuses
 * when the slug belongs to a tournament that is not a copy, or when the source is itself a copy.
 */
export async function writeCopy(db: Db, plan: Plan, source: { id: string; slug: string; createdBy: string | null }, madeAt: Date): Promise<WriteResult> {
  return db.transaction(async (tx) => {
    const registry = await readRegistry(tx);
    if (isCopy(source, registry) || source.id.startsWith(COPY_ID_PREFIX)) {
      throw new Refused(`/${source.slug} is a moment copy itself; copy the tournament it was made from`);
    }
    const taken = await tx.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
      .from(s.tournaments).where(inArray(s.tournaments.slug, [plan.slug]));
    const byId = await tx.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
      .from(s.tournaments).where(eq(s.tournaments.id, plan.id));
    for (const row of [...taken, ...byId]) {
      if (!isCopy(row, registry)) throw new Refused(`refusing to write /${plan.slug}: /${row.slug} exists and is not a moment copy`);
    }
    const existing = [...new Set([...taken, ...byId].map((r) => r.id))];
    await deleteCopies(tx, existing, registry);
    await tx.insert(s.users).values({ id: TOOL_USER_ID, nickname: 'Narzędzie momentów', displayName: 'Narzędzie momentów (db:moment)' }).onConflictDoNothing();
    await tx.insert(s.tournaments).values(plan.rows.tournament);
    for (const key of TABLE_ORDER) await insertRows(tx, key, plan.rows[key]);
    for (const id of existing) delete registry[id];
    registry[plan.id] = {
      slug: plan.slug, sourceId: source.id, sourceSlug: source.slug, moment: plan.moment.name,
      at: new Date(plan.moment.at).toISOString(), madeAt: madeAt.toISOString(),
    };
    await writeRegistry(tx, registry);
    return { replaced: existing.length > 0 };
  });
}

export interface CopyInfo { id: string; slug: string; entry: RegistryEntry | null; exists: boolean }

/** The copies the registry lists, and whether each still exists. */
export async function listCopies(db: Db): Promise<CopyInfo[]> {
  const registry = await readRegistry(db);
  const ids = Object.keys(registry);
  const rows = ids.length ? await db.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
    .from(s.tournaments).where(inArray(s.tournaments.id, ids)) : [];
  return ids.map((id) => {
    const row = rows.find((r) => r.id === id);
    return { id, slug: registry[id].slug, entry: registry[id], exists: !!row && isCopy(row, registry) };
  }).sort((a, b) => a.slug.localeCompare(b.slug));
}

export type RemoveWhat = { all: true } | { slugs: string[] } | { sourceSlug: string };

/**
 * Removes copies: all of them, the ones at these slugs, or every copy of one source. Refuses (and
 * removes nothing) when a named slug is not a copy. Returns the slugs removed.
 */
export async function removeCopies(db: Db, what: RemoveWhat): Promise<string[]> {
  return db.transaction(async (tx) => {
    const registry = await readRegistry(tx);
    let ids: string[];
    if ('all' in what) ids = Object.keys(registry);
    else if ('sourceSlug' in what) ids = Object.keys(registry).filter((id) => registry[id].sourceSlug === what.sourceSlug);
    else {
      const rows = await tx.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
        .from(s.tournaments).where(inArray(s.tournaments.slug, what.slugs));
      const missing = what.slugs.filter((slug) => !rows.some((r) => r.slug === slug));
      if (missing.length) throw new Refused(`no tournament at ${missing.map((x) => `/${x}`).join(', ')}`);
      const foreign = rows.filter((r) => !isCopy(r, registry));
      if (foreign.length) throw new Refused(`refusing to remove ${foreign.map((r) => `/${r.slug}`).join(', ')}: not a moment copy`);
      ids = rows.map((r) => r.id);
    }
    const present = ids.length ? await tx.select({ id: s.tournaments.id, slug: s.tournaments.slug, createdBy: s.tournaments.createdBy })
      .from(s.tournaments).where(inArray(s.tournaments.id, ids)) : [];
    // A registry entry whose tournament is not a copy (gone, or an id reused) only loses its entry.
    const mine = present.filter((r) => isCopy(r, registry));
    await deleteCopies(tx, mine.map((r) => r.id), registry);
    for (const id of ids) delete registry[id];
    await writeRegistry(tx, registry);
    return mine.map((r) => r.slug).sort();
  });
}
