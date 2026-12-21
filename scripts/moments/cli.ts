// npm run db:moment: copies an imported or seeded tournament to a new slug as it stood at a moment
// of its season, with every time moved so that the moment is now (docs/DEV_SETUP.md, "Season
// moments"). The copy is an ordinary public tournament; the source is only read.
//
//   npm run db:moment -- --tournament wiosenna --at matchday     -> /wiosenna-matchday
//   npm run db:moment -- --tournament pdl-s2 --every             -> one copy per moment it has
//   npm run db:moment -- --remove --all
//
// The database is the local PGlite folder unless --database or DATABASE_URL names another; the
// same checks as db:seed decide whether it may be written (scripts/db/target.ts): a local database
// always, staging only with --staging and only when the database says it is staging, anything
// else never. Like every database script, it reads no .env file and no service account.

import { platformSettings } from '../../src/platform/db/schema';
import type { Db } from '../../src/platform/db/types';
import { databaseUrlFrom } from '../db/args';
import { openDatabase, readEnvironment } from '../db/open';
import { describeTarget, parseDatabaseUrl } from '../db/target';
import { assertMayWriteMoments, parseMomentArgs, type MomentArgs } from './args';
import { copySlug, listCopies, planCopy, readTournament, removeCopies, writeCopy, type Plan } from './copy';
import { MOMENTS, MomentUnavailable, isMomentName } from './moments';
import { describePlan } from './report';

async function invalidate(site: string | undefined, slugs: string[]): Promise<void> {
  if (!site || !slugs.length) return;
  const secret = process.env.PLATFORM_OPS_SECRET;
  if (!secret) {
    console.warn('--site needs PLATFORM_OPS_SECRET (the same value the site runs with); the cache was not refreshed.');
    return;
  }
  for (const slug of slugs) {
    const response = await fetch(new URL('/api/platform/ops/invalidate', site), {
      method: 'POST', headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' }, body: JSON.stringify({ slug }),
    }).catch((e: unknown) => ({ ok: false, status: String(e) }) as const);
    if (!response.ok) console.warn(`  could not refresh the cache of /${slug} (${response.status})`);
  }
}

async function copyOne(db: Db, args: MomentArgs, sourceSlug: string, at: string, now: Date): Promise<Plan | null> {
  const source = await readTournament(db, { slug: sourceSlug });
  if (!source) throw new Error(`There is no tournament at /${sourceSlug}`);
  let plan: Plan;
  try {
    plan = planCopy(source, at, { now: now.getTime(), slug: args.slug });
  } catch (e) {
    if (e instanceof MomentUnavailable) {
      console.log(`  /${sourceSlug} has no "${at}" moment: ${e.message}.`);
      return null;
    }
    throw e;
  }
  const { replaced } = await writeCopy(db, plan, source.tournament, now);
  console.log(`${replaced ? 'Replaced' : 'Made'} /${plan.slug}`);
  for (const line of describePlan(source, plan)) console.log(`  ${line}`);
  return plan;
}

async function main() {
  const args = parseMomentArgs(process.argv.slice(2));
  const target = parseDatabaseUrl(databaseUrlFrom({ database: args.database, remote: false, staging: args.staging, phases: {}, only: [] }));
  const isLocal = target.kind === 'pglite' || target.local;
  // Refuse a remote database before connecting to it, unless --staging says it is meant.
  if (!isLocal) assertMayWriteMoments(target, args, null);
  const now = args.now ? new Date(args.now) : new Date();
  if (Number.isNaN(now.getTime())) throw new Error('--now takes an ISO date');

  const open = await openDatabase(target);
  try {
    if (isLocal) await open.migrate();
    const environment = await readEnvironment(open.db);
    assertMayWriteMoments(target, args, environment);
    if (isLocal && environment === null) {
      await open.db.insert(platformSettings).values({ key: 'environment', value: 'local' }).onConflictDoNothing();
    }
    console.log(`Database: ${describeTarget(target)}`);

    if (args.list) {
      const copies = await listCopies(open.db);
      if (!copies.length) console.log('No moment copies.');
      for (const c of copies) console.log(`  /${c.slug}  from /${c.entry?.sourceSlug} at ${c.entry?.moment} (${c.entry?.at}), made ${c.entry?.madeAt}${c.exists ? '' : '  [missing]'}`);
      return;
    }

    if (args.remove) {
      let removed: string[];
      if (args.all) removed = await removeCopies(open.db, { all: true });
      else if (args.slug) removed = await removeCopies(open.db, { slugs: [args.slug] });
      else if (args.at) {
        const slug = isMomentName(args.at) ? `${args.tournament}-${args.at}` : copySlug(args.tournament!, { name: 'date', at: Date.parse(args.at) });
        removed = await removeCopies(open.db, { slugs: [slug] });
      } else removed = await removeCopies(open.db, { sourceSlug: args.tournament! });
      console.log(removed.length ? `Removed ${removed.map((x) => `/${x}`).join(', ')}` : 'Nothing to remove.');
      await invalidate(args.site, removed);
      return;
    }

    const made: string[] = [];
    for (const at of args.every ? MOMENTS : [args.at!]) {
      const plan = await copyOne(open.db, args, args.tournament!, at, now);
      if (plan) made.push(plan.slug);
      else if (!args.every) process.exitCode = 2;
    }
    await invalidate(args.site, made);
  } finally {
    await open.close();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
