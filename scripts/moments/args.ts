// The options of `npm run db:moment`, and the check of the database it may write to.

import { describeTarget, type DatabaseTarget } from '../db/target';
import { MOMENTS } from './moments';

export interface MomentArgs {
  /** The source's slug (copying), or whose copies to remove. */
  tournament?: string;
  /** A moment's name or an ISO date. */
  at?: string;
  /** The copy's slug, instead of `<tournament>-<moment>`. */
  slug?: string;
  remove: boolean;
  all: boolean;
  list: boolean;
  /** Every moment of the tournament, one copy each. */
  every: boolean;
  database?: string;
  staging: boolean;
  /** A running site whose cache to refresh after a write (needs PLATFORM_OPS_SECRET). */
  site?: string;
  /** The time the copy is made for (default: now). */
  now?: string;
}

export const USAGE = [
  'npm run db:moment -- --tournament <slug> --at <moment|date>   copy a tournament at a moment',
  'npm run db:moment -- --tournament <slug> --every                one copy per moment it has',
  'npm run db:moment -- --list                                     the copies in the database',
  'npm run db:moment -- --remove --slug <copy>                     remove one copy',
  'npm run db:moment -- --remove --tournament <slug> [--at <m>]    remove the copies of one tournament',
  'npm run db:moment -- --remove --all                             remove every copy',
  `Moments: ${MOMENTS.join(', ')}, or a date with a zone (2026-06-10T19:30:00+02:00).`,
  'Options: --database <url> (a local PostgreSQL or pglite:<folder>), --staging, --site <url>, --now <date>.',
].join('\n');

export function parseMomentArgs(argv: string[]): MomentArgs {
  const args: MomentArgs = { remove: false, all: false, list: false, every: false, staging: false };
  const seen = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    // Every option is given once: a second --slug or --tournament would silently win over the first.
    if (seen.has(key)) throw new Error(`${key} is given twice`);
    seen.add(key);
    const next = () => {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`${key} needs a value`);
      return value;
    };
    if (key === '--tournament') args.tournament = next();
    else if (key === '--at') args.at = next();
    else if (key === '--slug') args.slug = next();
    else if (key === '--remove') args.remove = true;
    else if (key === '--all') args.all = true;
    else if (key === '--list') args.list = true;
    else if (key === '--every') args.every = true;
    else if (key === '--database') args.database = next();
    else if (key === '--staging') args.staging = true;
    else if (key === '--site') args.site = next();
    else if (key === '--now') args.now = next();
    else throw new Error(`Unknown option ${key}\n\n${USAGE}`);
  }
  if (args.site) assertSiteAllowed(args.site, args.staging);
  if (args.list) return args;
  if (args.remove) {
    if (!args.all && !args.slug && !args.tournament) throw new Error(`--remove needs --slug, --tournament or --all\n\n${USAGE}`);
    return args;
  }
  if (!args.tournament) throw new Error(`--tournament is required\n\n${USAGE}`);
  if (!args.at && !args.every) throw new Error(`--at or --every is required\n\n${USAGE}`);
  if (args.every && (args.at || args.slug)) throw new Error('--every makes one copy per moment; leave out --at and --slug');
  return args;
}

const LOCAL_SITE_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

/** --site sends PLATFORM_OPS_SECRET to the site: only to this machine, unless --staging says the site is staging. */
export function assertSiteAllowed(site: string, staging: boolean): void {
  let url: URL;
  try {
    url = new URL(site);
  } catch {
    throw new Error('--site takes the address of the running site, e.g. http://localhost:3300');
  }
  const local = LOCAL_SITE_HOSTS.has(url.hostname.toLowerCase());
  if (!local && !staging) {
    throw new Error(`db:moment refuses to send the ops secret to ${url.hostname}: --site must be on this machine, or the staging site with --staging.`);
  }
  if (!local && url.protocol !== 'https:') {
    throw new Error(`db:moment refuses to send the ops secret over ${url.protocol}: the staging site must be https.`);
  }
}

/**
 * Throws unless moment copies may be written to `target`. The seed's rules (scripts/db/target.ts):
 * a local database is always allowed unless it says it is something else; any other database
 * needs --staging and must itself say it is staging. `environment` is the database's own
 * `environment` setting, or null when it has none; `connected` is false before connecting, when
 * only the URL and the flags can be checked.
 */
export function assertMayWriteMoments(target: DatabaseTarget, flags: { staging: boolean }, environment: string | null, connected = true): void {
  if (target.kind === 'pglite' || target.local) {
    if (environment && environment !== 'local' && environment !== 'staging') {
      throw new Error(`db:moment refuses to write: the database says it is "${environment}".`);
    }
    return;
  }
  if (!flags.staging) {
    throw new Error(`db:moment refuses to write to a ${describeTarget(target)}. Only a local database or staging (with --staging) may hold moment copies.`);
  }
  if (connected && environment !== 'staging') {
    const said = environment === null ? 'missing' : `"${environment}"`;
    throw new Error(`db:moment refuses to write to a ${describeTarget(target)}: its app.platform_settings row "environment" is ${said}, not "staging".`);
  }
}
