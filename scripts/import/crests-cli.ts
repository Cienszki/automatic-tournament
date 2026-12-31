// npm run db:crests: fills `teams.crest` and the tournaments' `presentation.hero.logoFrame` in a local
// database that was imported before they existed, or whose logos changed since. Safe to run again. Local databases only (scripts/db/target.ts);
// stop dev:local first, and delete .next/cache/fetch-cache after.
//
//   npm run db:crests [-- --database pglite:<folder>]

import { databaseUrlFrom, parseDbArgs } from '../db/args';
import { openDatabase } from '../db/open';
import { describeTarget, parseDatabaseUrl } from '../db/target';
import { fillCrests } from './crests';
import { fillLogoFrames } from './logo-frames';

async function main(): Promise<void> {
  const target = parseDatabaseUrl(databaseUrlFrom(parseDbArgs(process.argv.slice(2))));
  if (target.kind === 'postgres' && !target.local) throw new Error('db:crests writes to a local database only');
  console.log(`Reading team logos for the ${describeTarget(target)}`);
  const open = await openDatabase(target);
  try {
    await open.migrate();
    const { written, problems } = await fillCrests(open.db);
    console.log(`${written} crests written, ${problems.length} logos could not be read.`);
    for (const p of problems) console.log(`  ${p.tournamentId}/${p.teamId}: ${p.reason}`);
    const frames = await fillLogoFrames(open.db);
    console.log(`${frames.written} tournaments' logos measured, ${frames.problems.length} could not be read.`);
    for (const p of frames.problems) console.log(`  ${p.tournamentId}: ${p.reason}`);
  } finally {
    await open.close();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
