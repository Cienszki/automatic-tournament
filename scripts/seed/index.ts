// The seed: one tournament per format, at a chosen phase, built from the row builders (WP-03).
// Used by `npm run db:seed`, by database tests, and later by the end-to-end, staging and load seeds,
// so they all describe the same world (TEST_STRATEGY.md section 2).
//
//   const world = buildSeed({ now: new Date('2026-11-20T12:00:00Z') });
//   await insertWorld(db, world);
//   buildSeed({ now, all: true, facts: FACTS })      every tournament and every fact (db:seed's default)
//
// Entry points: buildSeed, SEED_TOURNAMENTS, FACTS, insertWorld, removeTournaments, and the row builders.

import { matchSlugs } from '../../src/features/schedule';
import { createRandom } from './random';
import { MORE_TEAM_NAMES, TEAM_NAMES } from './names';
import { TournamentDraft, type DraftContext, type SeedCounters } from './draft';
import { applyFacts, isFact, unplaced, type Fact } from './facts';
import { buildGroupsPlayoffs, buildMmrLimited } from './tournaments/groups-playoffs';
import { buildLanQualifier } from './tournaments/lan-qualifier';
import { buildLeague, LEAGUE } from './tournaments/league';
import { isPhase, type Phase } from './tournaments/phase';
import { buildSwiss } from './tournaments/swiss';
import { mergeWorlds, type SeedWorld } from './world';

interface SeedTournament {
  id: string;
  format: string;
  phases: readonly Phase[];
  defaultPhase: Phase;
  teams: number;
  build: (ctx: DraftContext, phase: Phase, names: readonly string[]) => TournamentDraft;
  /** Built only when asked for (`all`, or `only`); the first four keep the seed's older shape. */
  optional?: true;
  /** Its own team names, so the names of the others do not move. */
  names?: readonly string[];
}

export const SEED_TOURNAMENTS: readonly SeedTournament[] = [
  { id: 'seed-liga', format: 'league with divisions', phases: ['registration', 'draw', 'mid-season', 'matchday', 'finished'], defaultPhase: 'mid-season', teams: 18, build: buildLeague },
  { id: 'seed-grupy', format: 'group stage with playoffs', phases: ['registration', 'draw', 'mid-season', 'matchday', 'playoffs', 'finished'], defaultPhase: 'playoffs', teams: 8, build: buildGroupsPlayoffs },
  { id: 'seed-swiss', format: 'Swiss', phases: ['registration', 'draw', 'mid-season', 'matchday', 'finished'], defaultPhase: 'finished', teams: 8, build: buildSwiss },
  { id: 'seed-lan', format: 'LAN qualifier', phases: ['registration', 'draw', 'mid-season', 'matchday', 'finished'], defaultPhase: 'mid-season', teams: 12, build: buildLanQualifier },
  {
    id: 'seed-mmr', format: 'MMR-limited groups scheduled by captains, with playoffs', phases: ['registration', 'draw', 'mid-season', 'matchday', 'playoffs', 'finished'],
    defaultPhase: 'matchday', teams: 12, build: buildMmrLimited, optional: true, names: MORE_TEAM_NAMES,
  },
];

/** The previous edition of seed-liga (the fact `previous-edition`): finished, half a year earlier, in one series with it. */
export const PREVIOUS_EDITION = { id: 'seed-liga-poprzednia', name: 'Liga testowa, sezon 0', shortName: 'Liga S0' };
export const SEED_SERIES_ID = 'seed-liga-series';

export interface SeedOptions {
  /** The moment the seed is built for: played matches lie before it, upcoming ones after. */
  now: Date;
  /** Same seed, same data. */
  seed?: string;
  /** Phase per tournament id; the rest get their default. */
  phases?: Record<string, string>;
  /** Only these tournament ids (default: the four, or all five with `all`). */
  only?: string[];
  /** Also the optional tournaments (seed-mmr). */
  all?: boolean;
  /** The facts of the page rows to write (facts.ts); none by default. */
  facts?: readonly string[];
}

export function buildSeed(options: SeedOptions): SeedWorld {
  for (const id of [...Object.keys(options.phases ?? {}), ...(options.only ?? [])]) {
    if (!SEED_TOURNAMENTS.some((t) => t.id === id)) throw new Error(`Unknown seed tournament ${id}`);
  }
  const facts = (options.facts ?? []).map((f) => {
    if (!isFact(f)) throw new Error(`Unknown fact ${f}`);
    return f;
  });
  const drafts = new Map<string, { draft: TournamentDraft; phase: Phase }>();
  let nameOffset = 0;
  for (const [index, t] of SEED_TOURNAMENTS.entries()) {
    // Each tournament numbers its players, teams and games in its own range, so a tournament gets
    // the same ids whether it is seeded alone or with the others.
    const counters: SeedCounters = { player: index * 1000, team: index * 100, dotaMatch: index * 100_000 };
    const names = t.names ?? TEAM_NAMES.slice(nameOffset, nameOffset + t.teams);
    if (!t.names) nameOffset += t.teams;
    const wanted = options.only?.length ? options.only.includes(t.id) : !t.optional || options.all;
    if (!wanted) continue;
    const phase = options.phases?.[t.id] ?? t.defaultPhase;
    if (!isPhase(phase) || !t.phases.includes(phase)) {
      throw new Error(`${t.id} (${t.format}) has no phase "${phase}"; it has ${t.phases.join(', ')}`);
    }
    const ctx: DraftContext = { random: createRandom(`${options.seed ?? 'seed'}:${t.id}`), counters, now: options.now };
    const draft = t.build(ctx, phase, names);
    if (phase === 'registration') closeSignUps(draft, new Date(options.now.getTime() + SIGN_UPS_LAST_MS));
    drafts.set(t.id, { draft, phase });
  }
  const notes = applyFacts(drafts, facts, options.now);
  const worlds = [...drafts.values()].map((d) => d.draft.world);
  const liga = drafts.get(LEAGUE.id);
  if (facts.includes('previous-edition') && liga) {
    worlds.push(previousEdition(options, liga.draft));
    notes.push({ fact: 'previous-edition', tournamentId: LEAGUE.id, where: `/${PREVIOUS_EDITION.id}, finished, in one series with /${LEAGUE.id}` });
  }
  const world = mergeWorlds(...worlds);
  giveSlugs(world);
  world.facts = [...notes, ...unplaced(facts, notes)];
  return world;
}

/** Open sign-ups have an end, so a page has a time left to count. */
const SIGN_UPS_LAST_MS = 9.5 * 24 * 3_600_000;
function closeSignUps({ world }: TournamentDraft, at: Date): void {
  for (const t of world.tournaments) {
    t.settings = { ...t.settings!, registration: { ...t.settings!.registration, closesAt: at.toISOString() } };
  }
}

/** The matches' addresses, once every match and team is there. */
function giveSlugs(world: SeedWorld): void {
  for (const t of world.tournaments) {
    const of = <T extends { tournamentId: string }>(rows: T[]) => rows.filter((r) => r.tournamentId === t.id);
    const slugs = matchSlugs(of(world.matches), { stages: of(world.stages), teams: of(world.teams) });
    for (const m of of(world.matches)) m.slug = slugs.get(m.id);
  }
}

/** The league of half a year earlier, with the same team names, finished. */
function previousEdition(options: SeedOptions, liga: TournamentDraft): SeedWorld {
  const index = SEED_TOURNAMENTS.length;
  const counters: SeedCounters = { player: index * 1000, team: index * 100, dotaMatch: index * 100_000 };
  const now = new Date(options.now.getTime() - 26 * 7 * 24 * 3_600_000);
  const ctx: DraftContext = { random: createRandom(`${options.seed ?? 'seed'}:${PREVIOUS_EDITION.id}`), counters, now };
  const draft = buildLeague(ctx, 'finished', TEAM_NAMES.slice(0, 18), PREVIOUS_EDITION);
  const series = { id: SEED_SERIES_ID, organizationId: draft.world.tournaments[0].organizationId, name: 'Liga testowa' };
  draft.world.series.push(series);
  draft.world.tournaments[0].seriesId = SEED_SERIES_ID;
  liga.world.tournaments[0].seriesId = SEED_SERIES_ID;
  return draft.world;
}

export const seedTournamentIds = (world: SeedWorld): string[] => world.tournaments.map((t) => t.id);

export { insertWorld, removeTournaments, countRows, emptyWorld, type SeedWorld, type FactNote } from './world';
export * from './builders';
export { createRandom, type Random } from './random';
export { TournamentDraft } from './draft';
export { PHASES, type Phase } from './tournaments/phase';
export { FACTS, type Fact } from './facts';
