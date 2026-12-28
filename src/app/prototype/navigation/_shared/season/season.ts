// A season at a moment: what every screen and every design reads. Make one with `seasonAt`; it is
// cheap (the heavy part is kept per gap between events, cut.ts) and everything on it is computed
// on first use. Nothing on it knows what happens after `now`.

import type { GroupStandings, Model, StatsDataset } from '@/features/stats';
import type { StandingRow } from '@/features/formats';
import type { FeatureKey, StateKey } from '../types';
import type { Place } from '../places';
import { liveGameOf, type LiveGame } from '../fixtures/live';
import { signedUpCount } from '../fixtures/moments';
import { personaOf, type Persona } from '../fixtures/persona';
import { cutAt, type Cut, type SeasonMatch } from './cut';
import { dayKey, DAY, HOUR } from './time';
import { buildUnits, currentUnit, unitByKey, type Format, type Unit } from './units';
import { lanView, type LanView } from './lan';
import { ROLES, type Group, type Player, type Role, type Team, type World } from './world';

export type { SeasonMatch } from './cut';
export type { Unit, Format } from './units';

export interface TableRow {
  team: Team;
  place: number;
  points: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gamesWon: number;
  gamesLost: number;
  /** Newest first. */
  form: ('W' | 'D' | 'L')[];
  /** Places won (+) or lost (-) in the last seven days. */
  move: number;
}
export interface Table { group: Group; rows: TableRow[]; standings: GroupStandings }

/** Where the tournament is. */
export type Phase = 'registration' | 'draw' | 'stage' | 'bracket' | 'over';
export interface PhaseSpan { id: string; kind: 'registration' | 'stage' | 'bracket'; name: string; start: number; end: number }

export type Result = 'W' | 'D' | 'L';

export interface SeasonOptions { state: StateKey; on?: readonly FeatureKey[] }

const opponentOf = (m: SeasonMatch, teamId: string) => (m.a === teamId ? m.b : m.a);

export class Season {
  readonly matches: SeasonMatch[];
  readonly zone: string;
  readonly format: Format;
  private memo = new Map<string, unknown>();

  constructor(readonly world: World, readonly now: number, readonly options: SeasonOptions, readonly cut: Cut) {
    this.matches = cut.matches;
    this.zone = world.timeZone;
    this.format = world.bundle.config.type as Format;
  }

  private once<T>(key: string, make: () => T): T {
    if (!this.memo.has(key)) this.memo.set(key, make());
    return this.memo.get(key) as T;
  }

  // -- Where we are -------------------------------------------------------------------------

  /** Registration is open and nothing is drawn yet. */
  get registrationOpen(): boolean { return this.now >= this.world.registration.opens && this.now < this.world.registration.closes; }
  get registration() { return this.world.registration; }
  get drawn(): boolean { return this.now >= this.world.registration.draw; }

  /** Every match before the bracket is over. */
  get stageOver(): boolean { return this.once('stageOver', () => this.drawn && this.matches.every((m) => m.stageKind === 'bracket' || m.status === 'done' || m.status === 'bye')); }

  get phase(): Phase {
    if (!this.drawn) return this.registrationOpen ? 'registration' : 'draw';
    if (this.champion) return 'over';
    const open = this.matches.filter((m) => m.status === 'upcoming' || m.status === 'live');
    return open.length && open.every((m) => m.stageKind === 'bracket') ? 'bracket' : 'stage';
  }

  /** The story's chapters with their dates, for timelines. Also the ones to come. */
  get phases(): PhaseSpan[] {
    const { registration: r, stages, matches } = this.world;
    return this.once('phases', () => [
      { id: 'registration', kind: 'registration' as const, name: 'registration', start: r.opens, end: r.closes },
      ...stages.map((s) => {
        const mine = matches.filter((m) => m.stageId === s.id && !m.bye);
        return { id: s.id, kind: s.kind === 'bracket' ? 'bracket' as const : 'stage' as const, name: s.name, start: Math.min(...mine.map((m) => m.at ?? m.start)), end: Math.max(...mine.map((m) => m.end)) };
      }),
    ]);
  }
  /** First and last moment of the whole story. */
  get span(): { start: number; end: number } { const p = this.phases; return { start: p[0].start, end: Math.max(...p.map((x) => x.end)) }; }

  // -- What the tournament has --------------------------------------------------------------

  get has() {
    const { stages, bundle } = this.world;
    return this.once('has', () => {
      const swiss = stages.some((s) => s.kind === 'swiss');
      const on = (k: FeatureKey) => this.options.on?.includes(k) ?? false;
      return {
        /** The LAN qualifier's flow chart, table and LAN bracket instead of plain tables. */
        swiss, lan: swiss && stages.some((s) => s.kind === 'bracket'), bracket: !swiss && stages.some((s) => s.kind === 'bracket'),
        divisions: this.format === 'league', groups: this.world.groups.length > 1,
        pickem: (['wiosenna', 'pdl'].includes(this.world.slug) && bundle.config.pickem.enabled) || on('pickem'),
        fantasy: on('fantasy'), cards: true,
        prizes: !!bundle.config.prizesEnabled, rules: bundle.rules.length > 0, trailer: !!bundle.config.trailerUrl, otherEditions: bundle.editions.length > 1,
      };
    });
  }

  // -- Teams and people ---------------------------------------------------------------------

  /** The teams people can see: signed up so far, best place first once there is a table. */
  /** In the order they signed up. */
  get signedUp(): readonly Team[] {
    return this.once('signedUp', () => this.world.teams.slice(0, this.drawn ? undefined : signedUpCount(this.registration, this.world.teams.length, this.now)));
  }
  get teams(): Team[] {
    return this.once('teams', () => {
      if (!this.drawn) return [...this.signedUp];
      const tier = (x: Team) => x.group?.tier ?? 99;
      const league = this.format === 'league';
      return [...this.world.teams].sort((a, b) => (league ? tier(a) - tier(b) : 0) || this.rankOf(a.id) - this.rankOf(b.id) || a.name.localeCompare(b.name, 'pl'));
    });
  }
  team(idOrSlug: string | null | undefined): Team | null {
    if (!idOrSlug) return null;
    const found = this.world.teamById.get(idOrSlug) ?? this.world.teamBySlug.get(idOrSlug) ?? null;
    return found && this.signedUp.includes(found) ? found : null;
  }
  get players(): Player[] { return this.once('players', () => this.teams.flatMap((x) => x.players)); }
  player(teamIdOrSlug: string, idOrSlug: string): Player | null {
    return this.team(teamIdOrSlug)?.players.find((p) => p.slug === idOrSlug || p.id === idOrSlug) ?? null;
  }
  persona(key: Parameters<typeof personaOf>[1]): Persona {
    return this.once(`persona:${key}`, () => personaOf(this.world, key, !this.drawn));
  }

  // -- Matches ------------------------------------------------------------------------------

  match(idOrSlug: string): SeasonMatch | null {
    return this.cut.byId.get(idOrSlug) ?? this.matches.find((m) => m.slug === idOrSlug) ?? null;
  }
  get live(): SeasonMatch[] { return this.once('live', () => this.matches.filter((m) => m.status === 'live').sort((a, b) => b.games.length - a.games.length || a.start - b.start)); }
  /** The one live match to show first. */
  get liveMatch(): SeasonMatch | null { return this.live.find((m) => this.liveGame(m)) ?? this.live[0] ?? null; }
  /** The game that is on in a live match; null between games. `now` defaults to the season's. */
  liveGame(m: SeasonMatch, now: number = this.now): LiveGame | null { return m.status === 'live' ? liveGameOf(this.world.matchById.get(m.id), now) : null; }
  get upcoming(): SeasonMatch[] {
    return this.once('upcoming', () => this.matches.filter((m) => m.status === 'upcoming').sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity)));
  }
  /** The next match to start, with both teams known if there is one. */
  get nextMatch(): SeasonMatch | null { return this.upcoming.find((m) => m.a && m.b) ?? this.upcoming[0] ?? null; }
  /** Newest first. */
  get results(): SeasonMatch[] { return this.once('results', () => this.matches.filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)); }
  lastResults(n: number): SeasonMatch[] { return this.results.slice(0, n); }
  get today(): SeasonMatch[] { return this.matchesOn(this.now); }
  matchesOn(at: number): SeasonMatch[] {
    const key = dayKey(at, this.zone);
    return this.matches.filter((m) => m.at !== null && m.status !== 'bye' && dayKey(m.at, this.zone) === key);
  }
  /** Oldest first. */
  matchesOf(teamId: string): SeasonMatch[] {
    return this.once(`of:${teamId}`, () => this.matches.filter((m) => m.status !== 'bye' && (m.a === teamId || m.b === teamId)));
  }
  nextOf(teamId: string): SeasonMatch | null { const mine = this.matchesOf(teamId); return mine.find((m) => m.status === 'live') ?? mine.filter((m) => m.status === 'upcoming').sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity))[0] ?? null; }
  lastOf(teamId: string): SeasonMatch | null { return this.matchesOf(teamId).filter((m) => m.status === 'done').sort((a, b) => b.end - a.end)[0] ?? null; }
  h2h(a: string, b: string): SeasonMatch[] { return this.matches.filter((m) => (m.a === a && m.b === b) || (m.a === b && m.b === a)); }
  resultFor(m: SeasonMatch, teamId: string): Result | null {
    if (m.status !== 'done') return null;
    return m.winnerId ? (m.winnerId === teamId ? 'W' : 'L') : 'D';
  }
  /** A team's series so far: wins, draws, losses. */
  recordOfTeam(teamId: string): { w: number; d: number; l: number } {
    const r = { w: 0, d: 0, l: 0 };
    for (const m of this.matchesOf(teamId)) { if (m.kind === 'showmatch' || this.world.replaced.has(m.id)) continue; const x = this.resultFor(m, teamId); if (x === 'W') r.w++; else if (x === 'D') r.d++; else if (x === 'L') r.l++; }
    return r;
  }
  /** Won (or, when `lost`, lost) series in a row, newest first. */
  streakOf(teamId: string): { result: Result; length: number } | null {
    const mine = this.matchesOf(teamId).filter((m) => m.status === 'done').sort((a, b) => b.end - a.end).map((m) => this.resultFor(m, teamId)!);
    if (!mine.length) return null;
    let length = 0;
    while (mine[length] === mine[0]) length++;
    return { result: mine[0], length };
  }
  opponent(m: SeasonMatch, teamId: string): Team | null { return this.team(opponentOf(m, teamId)); }
  /** A bracket slot's team, or where it will come from. */
  slot(m: SeasonMatch, side: 'a' | 'b'): { team: Team | null; from: { code: string | null; result: 'winner' | 'loser' } | null } {
    const feeder = side === 'a' ? m.feederA : m.feederB;
    return { team: this.team(m[side]), from: feeder ? { code: this.world.matchById.get(feeder.matchId)?.code ?? null, result: feeder.result } : null };
  }

  // -- Tables -------------------------------------------------------------------------------

  get tables(): Table[] {
    return this.once('tables', () => {
      const before = this.drawn ? cutAt(this.world, Math.max(this.world.registration.draw, this.now - 7 * DAY)).tables : [];
      return !this.drawn ? [] : this.cut.tables.flatMap((standings): Table[] => {
        const group = this.world.groupById.get(standings.groupId);
        if (!group) return [];
        const earlier = new Map(before.find((x) => x.groupId === group.id)?.standings.rows.map((r) => [r.teamId, r]) ?? []);
        const started = [...earlier.values()].some((r) => r.record.played > 0);
        return [{ group, standings, rows: standings.standings.rows.flatMap((r) => this.row(r, started ? earlier.get(r.teamId) : undefined)) }];
      });
    });
  }
  private row(r: StandingRow, earlier: StandingRow | undefined): TableRow[] {
    const team = this.world.teamById.get(r.teamId);
    if (!team) return [];
    const { points, played, wins, draws, losses, gamesWon, gamesLost } = r.record;
    const form = this.matchesOf(team.id).filter((m) => m.status === 'done' && m.stageKind !== 'bracket').sort((a, b) => b.end - a.end).slice(0, 5).map((m) => this.resultFor(m, team.id)!);
    return [{ team, place: r.place, points, played, wins, draws, losses, gamesWon, gamesLost, form, move: earlier ? earlier.place - r.place : 0 }];
  }
  table(groupIdOrSlug: string): Table | null { return this.tables.find((x) => x.group.id === groupIdOrSlug || x.group.slug === groupIdOrSlug) ?? null; }
  tableOf(teamId: string): Table | null { return this.tables.find((x) => x.rows.some((r) => r.team.id === teamId)) ?? null; }
  /** A team's place in its table; 999 before there is one. */
  rankOf(teamId: string): number {
    const final = this.stageOver && this.lan ? this.lan.sim.placements.find((p) => p.teamId === teamId) : undefined;
    return final?.place ?? this.tables.flatMap((x) => x.rows).find((r) => r.team.id === teamId)?.place ?? 999;
  }
  /** Whoever leads the top table, once somebody has played. */
  get leader(): TableRow | null { const row = this.tables[0]?.rows[0]; return row && row.played > 0 ? row : null; }
  get movers(): TableRow[] { return this.tables.flatMap((x) => x.rows).filter((r) => r.move !== 0).sort((a, b) => Math.abs(b.move) - Math.abs(a.move) || b.move - a.move); }

  /** The LAN qualifier as the live flow chart, table and LAN bracket draw it; null for other formats. */
  get lan(): LanView | null { return this.once('lan', () => (this.has.lan && this.drawn ? lanView(this) : null)); }

  // -- Bracket ------------------------------------------------------------------------------

  get bracket(): SeasonMatch[] { return this.once('bracket', () => this.matches.filter((m) => m.stageKind === 'bracket').sort((a, b) => a.round - b.round || a.position - b.position)); }
  get champion(): Team | null {
    return this.once('champion', () => {
      const final = [...this.bracket].sort((a, b) => b.end - a.end).find((m) => !m.nextWinner && m.side !== 'third_place');
      return final?.status === 'done' ? this.team(final.winnerId) : null;
    });
  }

  // -- Schedule -----------------------------------------------------------------------------

  get units(): Unit[] {
    return this.once('units', () => {
      const rounds = Math.max(0, ...this.world.matches.filter((m) => m.stageKind === 'swiss' && !m.lqSlot?.startsWith('tb')).map((m) => m.round));
      return this.drawn ? buildUnits(this.format, this.matches, this.zone, rounds, this.has.lan) : [];
    });
  }
  get unitIndex(): number { return currentUnit(this.units, this.now, this.zone); }
  unit(key: string): Unit | null { return unitByKey(this.units, key); }
  unitOf(m: SeasonMatch): Unit | null { return this.units.find((u) => u.matches.some((x) => x.id === m.id)) ?? null; }
  /** Every day with a match, in order. */
  get days(): { key: string; at: number; matches: SeasonMatch[] }[] {
    return this.once('days', () => {
      const out = new Map<string, SeasonMatch[]>();
      for (const m of this.matches) if (m.at !== null && m.status !== 'bye') { const k = dayKey(m.at, this.zone); out.set(k, [...(out.get(k) ?? []), m]); }
      return [...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([key, matches]) => ({ key, at: matches[0].at!, matches }));
    });
  }

  // -- Statistics ---------------------------------------------------------------------------

  get dataset(): StatsDataset { return this.cut.dataset(); }
  /** The stats hub's model of the games played so far. Built on first use (some 20 ms). */
  get model(): Model { return this.cut.model(); }
  get hasStats(): boolean { return this.dataset.games.length > 0; }
  get roles(): readonly Role[] { return ROLES; }
  hoursUntil(at: number): number { return (at - this.now) / HOUR; }
}

/** The season at a moment. Two calls in the same gap between events share everything heavy. */
export function seasonAt(world: World, now: number, options: SeasonOptions): Season {
  return new Season(world, now, options, cutAt(world, now));
}

export const sectionPlace = (kind: 'tables' | 'bracket' | 'swiss' | 'lan'): Place => ({ kind });
