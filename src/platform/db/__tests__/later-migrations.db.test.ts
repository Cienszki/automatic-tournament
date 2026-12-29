// @vitest-environment node
// A database that already ran the earlier migrations reaches the same tables as a new one, with its
// rows kept: every migration after 0002 is run on a database that stopped there.

import fs from 'fs';
import os from 'os';
import path from 'path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIGRATIONS_FOLDER } from '../migrations';
import { createTestDb, type TestDb } from '../testing';

const STOPPED_AT = '0002_match_slugs';
const COLUMNS = `select table_schema, table_name, column_name, data_type, is_nullable, column_default from information_schema.columns
  where table_schema in ('app', 'bot') order by 1, 2, 3`;

let fresh: TestDb;
const old = new PGlite();
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'dota2inhouse-migrations-'));
beforeAll(async () => {
  fresh = await createTestDb();
  const journal = JSON.parse(fs.readFileSync(path.join(MIGRATIONS_FOLDER, 'meta/_journal.json'), 'utf8')) as { entries: { tag: string }[] };
  const entries = journal.entries.slice(0, journal.entries.findIndex((e) => e.tag === STOPPED_AT) + 1);
  fs.mkdirSync(path.join(folder, 'meta'));
  fs.writeFileSync(path.join(folder, 'meta/_journal.json'), JSON.stringify({ ...journal, entries }));
  for (const { tag } of entries) fs.copyFileSync(path.join(MIGRATIONS_FOLDER, `${tag}.sql`), path.join(folder, `${tag}.sql`));
  await migrate(drizzle(old), { migrationsFolder: folder });
});
afterAll(async () => {
  await Promise.all([fresh?.close(), old.close()]);
  fs.rmSync(folder, { recursive: true, force: true });
});

describe('a database that stopped at an earlier migration', () => {
  it('runs only the later ones, and ends with the tables of a new one', async () => {
    const before = (await old.query(COLUMNS)).rows;
    expect(before.length).toBeGreaterThan(100);
    await migrate(drizzle(old), { migrationsFolder: MIGRATIONS_FOLDER });
    const after = (await old.query(COLUMNS)).rows;
    expect(after).toEqual((await fresh.client.query(COLUMNS)).rows);
    expect(after.length).toBeGreaterThan(before.length);
    const ran = async (db: PGlite) => (await db.query<{ n: number }>('select count(*)::int as n from drizzle.__drizzle_migrations')).rows[0].n;
    expect(await ran(old)).toBe(await ran(fresh.client));
  });
});
