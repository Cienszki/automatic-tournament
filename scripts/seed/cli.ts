// npm run db:seed: writes the seed tournaments into a local database, replacing earlier seed
// tournaments (ids starting with `seed-`). Nothing else in the database is touched.
//
//   npm run db:seed                                          local PGlite folder .local/pglite
//   npm run db:seed -- --phase seed-liga=finished            another phase for one tournament
//   npm run db:seed -- --only seed-swiss --phase seed-swiss=registration
//   npm run db:seed -- --facts none                          no facts of the page rows
//   npm run db:seed -- --fact walkover --fact casters        only these facts
//   npm run db:seed -- --database postgres://postgres:postgres@localhost:5432/postgres
//   npm run db:seed -- --staging                             staging; see scripts/db/target.ts
//
// Five tournaments (seed-liga, seed-grupy, seed-swiss, seed-lan, seed-mmr) and every fact of
// scripts/seed/facts.ts by default, with the previous edition of seed-liga.
// Phases: registration, draw, mid-season, matchday, playoffs (formats with playoffs), finished.
// A local database is migrated after it says what it is; staging is migrated only by CI's approved job.

import { platformSettings } from '../../src/platform/db/schema';
import { databaseUrlFrom, parseDbArgs } from '../db/args';
import { openDatabase, readEnvironment } from '../db/open';
import { assertMaySeed, describeTarget, parseDatabaseUrl } from '../db/target';
import { buildSeed, countRows, FACTS, insertWorld, PREVIOUS_EDITION, SEED_TOURNAMENTS } from './index';

/** Takes the seed's own options (--facts, --fact) out of the command line; the rest are the database scripts' options. */
export function seedOptions(argv: string[]): { facts: string[]; rest: string[] } {
  const rest: string[] = [];
  let facts: string[] | null = null;
  const picked: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--facts') {
      const value = argv[++i];
      if (!value) throw new Error('--facts takes all, none or a comma-separated list');
      facts = value === 'all' ? [...FACTS] : value === 'none' ? [] : value.split(',').map((x) => x.trim()).filter(Boolean);
    } else if (argv[i] === '--fact') {
      const value = argv[++i];
      if (!value) throw new Error('--fact takes the name of a fact');
      picked.push(value);
    } else rest.push(argv[i]);
  }
  return { facts: picked.length ? [...(facts ?? []), ...picked] : facts ?? [...FACTS], rest };
}

async function main() {
  const { facts, rest } = seedOptions(process.argv.slice(2));
  const args = parseDbArgs(rest);
  const target = parseDatabaseUrl(databaseUrlFrom(args));
  const isLocal = target.kind === 'pglite' || target.local;
  if (!isLocal && !args.staging) assertMaySeed(target, args, null);

  const world = buildSeed({ now: new Date(), phases: args.phases, only: args.only, all: true, facts });
  const open = await openDatabase(target);
  try {
    // The database says what it is before anything is written to it, migrations included.
    const environment = await readEnvironment(open.db);
    assertMaySeed(target, args, environment);
    if (isLocal) await open.migrate();
    if (isLocal && environment === null) {
      await open.db.insert(platformSettings).values({ key: 'environment', value: 'local' }).onConflictDoNothing();
    }
    console.log(`Seeding the ${describeTarget(target)}`);
    await insertWorld(open.db, world);
    for (const t of world.tournaments) {
      const entry = SEED_TOURNAMENTS.find((s) => s.id === t.id);
      const matches = world.matches.filter((m) => m.tournamentId === t.id);
      const phase = entry ? args.phases[t.id] ?? entry.defaultPhase : 'finished';
      console.log(`  /${t.slug}  ${entry?.format ?? `league with divisions, previous edition (${PREVIOUS_EDITION.name})`}, ${phase}: ` +
        `${world.teams.filter((x) => x.tournamentId === t.id).length} teams, ` +
        `${matches.filter((m) => m.status === 'completed').length} of ${matches.length} matches played` +
        `${matches.some((m) => m.status === 'live') ? `, ${matches.filter((m) => m.status === 'live').length} live` : ''}`);
    }
    if (world.facts.length) {
      console.log('Facts:');
      for (const f of world.facts) console.log(`  ${f.fact.padEnd(16)} ${f.tournamentId ? `/${f.tournamentId}  ` : ''}${f.where}`);
    }
    console.log('Rows:', JSON.stringify(countRows(world)));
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
