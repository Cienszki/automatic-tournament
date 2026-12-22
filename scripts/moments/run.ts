// What `npm run db:moment` does, with the database connection passed in so that tests can check
// the decision about where it may write without a database (cli.ts passes the real one).
//
// The order matters: a remote URL without --staging is refused before connecting; after
// connecting, the database's own `environment` row decides (a remote one must say "staging").

import { platformSettings } from '../../src/platform/db/schema';
import type { Db } from '../../src/platform/db/types';
import type { OpenDatabase } from '../db/open';
import { describeTarget, parseDatabaseUrl, type DatabaseTarget } from '../db/target';
import { assertMayWriteMoments, parseMomentArgs, type MomentArgs } from './args';
import { copySlug, listCopies, planCopy, readTournament, removeCopies, writeCopy, type Plan } from './copy';
import { MOMENTS, MomentUnavailable, isMomentName } from './moments';
import { describePlan } from './report';

export interface RunDeps {
  open: (target: DatabaseTarget) => Promise<OpenDatabase>;
  readEnvironment: (db: Db) => Promise<string | null>;
  /** What the command does once the database may be written; the real one by default. */
  act?: (db: Db, args: MomentArgs, now: Date) => Promise<number>;
  log?: (line: string) => void;
  env?: NodeJS.ProcessEnv;
}

async function invalidate(site: string | undefined, slugs: string[], env: NodeJS.ProcessEnv, log: (l: string) => void): Promise<void> {
  if (!site || !slugs.length) return;
  const secret = env.PLATFORM_OPS_SECRET;
  if (!secret) {
    log('--site needs PLATFORM_OPS_SECRET (the same value the site runs with); the cache was not refreshed.');
    return;
  }
  for (const slug of slugs) {
    const response = await fetch(new URL('/api/platform/ops/invalidate', site), {
      method: 'POST', headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' }, body: JSON.stringify({ slug }),
    }).catch((e: unknown) => ({ ok: false, status: String(e) }) as const);
    if (!response.ok) log(`  could not refresh the cache of /${slug} (${response.status})`);
  }
}

async function copyOne(db: Db, args: MomentArgs, at: string, now: Date, log: (l: string) => void): Promise<Plan | null> {
  const sourceSlug = args.tournament!;
  const source = await readTournament(db, { slug: sourceSlug });
  if (!source) throw new Error(`There is no tournament at /${sourceSlug}`);
  let plan: Plan;
  try {
    plan = planCopy(source, at, { now: now.getTime(), slug: args.slug });
  } catch (e) {
    if (e instanceof MomentUnavailable) {
      log(`  /${sourceSlug} has no "${at}" moment: ${e.message}.`);
      return null;
    }
    throw e;
  }
  const { replaced } = await writeCopy(db, plan, source.tournament, now);
  log(`${replaced ? 'Replaced' : 'Made'} /${plan.slug}`);
  for (const line of describePlan(source, plan)) log(`  ${line}`);
  return plan;
}

/** Lists, removes or makes copies. Returns the exit code. */
export function actOn(env: NodeJS.ProcessEnv, log: (l: string) => void) {
  return async (db: Db, args: MomentArgs, now: Date): Promise<number> => {
    if (args.list) {
      const copies = await listCopies(db);
      if (!copies.length) log('No moment copies.');
      for (const c of copies) log(`  /${c.slug}  from /${c.entry?.sourceSlug} at ${c.entry?.moment} (${c.entry?.at}), made ${c.entry?.madeAt}${c.exists ? '' : '  [missing]'}`);
      return 0;
    }
    if (args.remove) {
      let removed: string[];
      if (args.all) removed = await removeCopies(db, { all: true });
      else if (args.slug) removed = await removeCopies(db, { slugs: [args.slug] });
      else if (args.at) {
        const slug = isMomentName(args.at) ? `${args.tournament}-${args.at}` : copySlug(args.tournament!, { name: 'date', at: Date.parse(args.at) });
        removed = await removeCopies(db, { slugs: [slug] });
      } else removed = await removeCopies(db, { sourceSlug: args.tournament! });
      log(removed.length ? `Removed ${removed.map((x) => `/${x}`).join(', ')}` : 'Nothing to remove.');
      await invalidate(args.site, removed, env, log);
      return 0;
    }
    const made: string[] = [];
    let code = 0;
    for (const at of args.every ? MOMENTS : [args.at!]) {
      const plan = await copyOne(db, args, at, now, log);
      if (plan) made.push(plan.slug);
      else if (!args.every) code = 2;
    }
    await invalidate(args.site, made, env, log);
    return code;
  };
}

export async function runMoments(argv: string[], deps: RunDeps): Promise<number> {
  const env = deps.env ?? process.env;
  const log = deps.log ?? ((line: string) => console.log(line));
  const args = parseMomentArgs(argv);
  const target = parseDatabaseUrl(args.database ?? env.DATABASE_URL);
  const isLocal = target.kind === 'pglite' || target.local;
  // A remote database without --staging is refused before connecting to it.
  if (!isLocal && !args.staging) assertMayWriteMoments(target, args, null, false);
  const now = args.now ? new Date(args.now) : new Date();
  if (Number.isNaN(now.getTime())) throw new Error('--now takes an ISO date');

  const open = await deps.open(target);
  try {
    // The database says what it is before anything is written to it, migrations included.
    const environment = await deps.readEnvironment(open.db);
    assertMayWriteMoments(target, args, environment);
    if (isLocal) await open.migrate();
    if (isLocal && environment === null) {
      await open.db.insert(platformSettings).values({ key: 'environment', value: 'local' }).onConflictDoNothing();
    }
    log(`Database: ${describeTarget(target)}`);
    return await (deps.act ?? actOn(env, log))(open.db, args, now);
  } finally {
    await open.close();
  }
}
