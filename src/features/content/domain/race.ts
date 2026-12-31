// Nagrody as a race: one line for each rule, with its prizes and whoever stands closest to them now
// or has won them (docs/overhaul/prototypes/navigation/PRIZES.md). Pure: the loader gives the rows.

import type { Place } from '@/features/site';
import type { Model } from '@/features/stats';
import { pictureAddress } from '@/platform/text';
import type { Contest } from './contest';
import { finalLeaders, statisticLeaders, type Leader } from './leaders';
import { finalMatch, finalPlaces, stillIn, teamsOnPlaces } from './placings';
import { parsePrizeRule, placeOfCategory, type PlaceRule, type PrizeRule } from './prize-rule';

export interface NamedPlayer { id: string; name: string | null; teamId: string | null; avatarUrl: string | null }

/** A stored prize, with the winner the organizer named, if any. */
export interface PrizeRow {
  id: string;
  category: string;
  description: string;
  details: string | null;
  rule: unknown;
  quantity: number | null;
  amount: number | null;
  currency: string | null;
  imageUrl: string | null;
  winnerTeamId: string | null;
  /** `name` is null for an account we know no name of. */
  winnerPlayer: NamedPlayer | null;
  winnerName: string | null;
}

export interface PrizeTeam { id: string; /** Its name in addresses. */ slug: string; name: string; tag: string | null; logoUrl: string | null }

/** Somebody with the page that tells more of them; null when there is none (nobody knows their team). */
export type Linked<T> = T & { to: Place | null };

export interface PrizeItem {
  id: string;
  /** The prize's name; null for money. */
  name: string | null;
  /** What the organizer adds about the thing: a hint on the page. */
  note: string | null;
  /** The note of a row from the old platform, which has no rule yet: part of what the page says. */
  written: boolean;
  quantity: number | null;
  money: { amount: number; currency: string } | null;
  imageUrl: string | null;
}

/** Who the line points at. `open`: nobody can be told yet. */
export type Standing =
  | { kind: 'won'; teams: PrizeTeam[] }
  | { kind: 'running'; teams: PrizeTeam[]; of: number }
  | { kind: 'leaders'; leaders: Linked<Leader>[] }
  | { kind: 'player'; player: Linked<NamedPlayer> }
  | { kind: 'name'; name: string }
  | { kind: 'open' };

export interface RaceLine {
  key: string;
  /** Null for a row from the old platform whose category names no place: its own words are all there is. */
  rule: PrizeRule | null;
  /** The organizer's name of the prize ("Rzeźnik"); empty for a place. */
  title: string;
  items: PrizeItem[];
  now: Standing;
}

export interface RaceFacts {
  contest: Contest;
  teams: ReadonlyMap<string, PrizeTeam>;
  /** The names in addresses of everyone in a team now, by `personKey`. */
  players: Readonly<Record<string, string>>;
  /** Teams that play no more, for any reason: they are not in the running. */
  outOfPlay: ReadonlySet<string>;
  /** Those of them the organizer rejected or banned: they win nothing. A team that was knocked out may still have a place. */
  thrownOut: ReadonlySet<string>;
  /** The season's statistics; null when no prize needs them or nothing has been played. */
  model: Model | null;
}

export const personKey = (teamId: string, steamId: string) => `${teamId}:${steamId}`;

/** A player's panel on their team's page; one who left the team has only the team's page. */
function pageOf(teamId: string | null, playerId: string, facts: RaceFacts): Place | null {
  const team = teamId ? facts.teams.get(teamId) : undefined;
  if (!team) return null;
  const player = facts.players[personKey(team.id, playerId)];
  return player ? { kind: 'player', team: team.slug, id: player } : { kind: 'team', id: team.slug };
}

const ruleOf = (row: PrizeRow): PrizeRule | null => parsePrizeRule(row.rule) ?? placeOfCategory(row.category);

/** Whether any of the prizes is decided by the statistics (their dataset is read only then). */
export const needsStatistics = (rows: readonly PrizeRow[]): boolean =>
  rows.some((r) => ['statistic', 'final-mvp'].includes(ruleOf(r)?.kind ?? ''));

/** The winner the organizer named, as one word; prizes with different winners are different lines. */
const winnerKey = (row: PrizeRow): string =>
  (row.winnerTeamId && `team:${row.winnerTeamId}`) || (row.winnerPlayer && `player:${row.winnerPlayer.id}`) || (row.winnerName && `name:${row.winnerName}`) || '';

/** Prizes of one line: the same rule and the same named winner, and off the places also the same name. */
function keyOf(row: PrizeRow, rule: PrizeRule | null): string {
  if (rule?.kind === 'place') return `place:${rule.from}-${rule.to}:${winnerKey(row)}`;
  const settings = !rule ? '' : rule.kind === 'statistic' ? [rule.metric, rule.by, rule.role ?? ''].join(':') : rule.kind === 'hand' ? rule.how : '';
  return `${rule?.kind ?? 'text'}:${settings}:${row.category.trim()}:${winnerKey(row)}`;
}

/** With this many prizes at most they stand on Start and have no page of their own (NAVIGATION.md section 15). */
const FEW = 2;
export type PrizesPlace = 'page' | 'start';

/** Where `count` visible prizes are shown. None keeps the page: it says that they are still to come, or shows the organizer's graphic. */
export const prizesPlace = (count: number): PrizesPlace => (count > 0 && count <= FEW ? 'start' : 'page');

function itemOf(row: PrizeRow): PrizeItem {
  const money = row.amount !== null && row.currency !== null ? { amount: row.amount, currency: row.currency } : null;
  // Rows from the old platform may hold the prize itself in the description.
  const name = row.details?.trim() || (money ? null : row.description.trim());
  const note = row.details?.trim() || money ? row.description.trim() : '';
  return { id: row.id, name: name || null, note: note || null, written: row.rule === null, quantity: row.quantity, money, imageUrl: pictureAddress(row.imageUrl) };
}

const teamsOf = (facts: RaceFacts, ids: readonly string[]): PrizeTeam[] => ids.flatMap((id) => facts.teams.get(id) ?? []);

/** The winner the organizer named; every prize of a line has the same one. */
function named(row: PrizeRow, facts: RaceFacts): Standing | null {
  const teams = row.winnerTeamId ? teamsOf(facts, [row.winnerTeamId]) : [];
  if (teams.length) return { kind: 'won', teams };
  if (row.winnerPlayer) return { kind: 'player', player: { ...row.winnerPlayer, to: pageOf(row.winnerPlayer.teamId, row.winnerPlayer.id, facts) } };
  return row.winnerName ? { kind: 'name', name: row.winnerName } : null;
}

function placeNow(rule: PlaceRule, facts: RaceFacts): Standing {
  const places = finalPlaces(facts.contest);
  // A place of a team that was thrown out stays open, for the organizer to name a winner; nobody moves up.
  const teams = teamsOf(facts, teamsOnPlaces(places, rule.from, rule.to).filter((id) => !facts.thrownOut.has(id)));
  if (teams.length) return { kind: 'won', teams };
  // Only the first place says who is still in: for any other the same teams would be repeated.
  const running = rule.from === 1 && !places.length ? stillIn(facts.contest, facts.outOfPlay) : null;
  const left = running ? [...facts.teams.values()].filter((t) => running.teamIds.includes(t.id)) : [];
  return running && left.length ? { kind: 'running', teams: left, of: running.of } : { kind: 'open' };
}

function leadersNow(rule: PrizeRule, facts: RaceFacts): Standing {
  if (!facts.model) return { kind: 'open' };
  if (rule.kind === 'statistic') return leading(statisticLeaders(facts.model, rule), facts);
  const final = finalMatch(facts.contest);
  return final?.status === 'completed' ? leading(finalLeaders(facts.model, final.id), facts) : { kind: 'open' };
}
const leading = (leaders: Leader[], facts: RaceFacts): Standing =>
  (leaders.length ? { kind: 'leaders', leaders: leaders.map((x) => ({ ...x, to: pageOf(x.teamId, x.playerId, facts) })) } : { kind: 'open' });

function standingOf(rule: PrizeRule | null, rows: readonly PrizeRow[], facts: RaceFacts): Standing {
  const winner = named(rows[0], facts);
  if (winner) return winner;
  if (!rule || rule.kind === 'hand') return { kind: 'open' };
  return rule.kind === 'place' ? placeNow(rule, facts) : leadersNow(rule, facts);
}

/** The lines, in the order of their first prize. `rows` are the visible prizes in their stored order. */
export function buildRace(rows: readonly PrizeRow[], facts: RaceFacts): RaceLine[] {
  const lines = new Map<string, { rule: PrizeRule | null; rows: PrizeRow[] }>();
  for (const row of rows) {
    const rule = ruleOf(row);
    const key = keyOf(row, rule);
    lines.set(key, { rule, rows: [...(lines.get(key)?.rows ?? []), row] });
  }
  return [...lines].map(([key, line]) => ({
    key, rule: line.rule, title: line.rule?.kind === 'place' ? '' : line.rows[0].category.trim(),
    items: line.rows.map(itemOf), now: standingOf(line.rule, line.rows, facts),
  }));
}
