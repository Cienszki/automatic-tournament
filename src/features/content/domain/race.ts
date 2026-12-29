// Nagrody as a race: one line for each rule, with its prizes and whoever stands closest to them now
// or has won them (docs/overhaul/prototypes/navigation/PRIZES.md). Pure: the loader gives the rows.

import type { Model } from '@/features/stats';
import type { Contest } from './contest';
import { finalLeaders, statisticLeaders, type Leader } from './leaders';
import { finalMatch, finalPlaces, stillIn, teamsOnPlaces } from './placings';
import { parsePrizeRule, placeOfCategory, type PlaceRule, type PrizeRule } from './prize-rule';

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
  winnerPlayer: { id: string; name: string; teamId: string | null; avatarUrl: string | null } | null;
  winnerName: string | null;
}

export interface PrizeTeam { id: string; name: string; logoUrl: string | null }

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
  | { kind: 'leaders'; leaders: Leader[] }
  | { kind: 'player'; leader: Omit<Leader, 'value' | 'first'> }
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
  /** Teams that were thrown out or withdrew: they win nothing. */
  outOfPlay: ReadonlySet<string>;
  /** The season's statistics; null when no prize needs them or nothing has been played. */
  model: Model | null;
}

const ruleOf = (row: PrizeRow): PrizeRule | null => parsePrizeRule(row.rule) ?? placeOfCategory(row.category);

/** Whether any of the prizes is decided by the statistics (their dataset is read only then). */
export const needsStatistics = (rows: readonly PrizeRow[]): boolean =>
  rows.some((r) => ['statistic', 'final-mvp'].includes(ruleOf(r)?.kind ?? ''));

/** Prizes of one line: the same rule, and off the places also the same name. */
function keyOf(row: PrizeRow, rule: PrizeRule | null): string {
  if (rule?.kind === 'place') return `place:${rule.from}-${rule.to}`;
  const settings = !rule ? '' : rule.kind === 'statistic' ? [rule.metric, rule.by, rule.role ?? ''].join(':') : rule.kind === 'hand' ? rule.how : '';
  return `${rule?.kind ?? 'text'}:${settings}:${row.category.trim()}`;
}

function itemOf(row: PrizeRow): PrizeItem {
  const money = row.amount !== null && row.currency !== null ? { amount: row.amount, currency: row.currency } : null;
  // Rows from the old platform may hold the prize itself in the description.
  const name = row.details?.trim() || (money ? null : row.description.trim());
  const note = row.details?.trim() || money ? row.description.trim() : '';
  return { id: row.id, name: name || null, note: note || null, written: row.rule === null, quantity: row.quantity, money, imageUrl: row.imageUrl };
}

const teamsOf = (facts: RaceFacts, ids: readonly string[]): PrizeTeam[] => ids.flatMap((id) => facts.teams.get(id) ?? []);

/** The winner the organizer named, on whichever prize of the line. */
function named(rows: readonly PrizeRow[], facts: RaceFacts): Standing | null {
  for (const row of rows) {
    const teams = row.winnerTeamId ? teamsOf(facts, [row.winnerTeamId]) : [];
    if (teams.length) return { kind: 'won', teams };
    if (row.winnerPlayer) {
      const { id, ...rest } = row.winnerPlayer;
      return { kind: 'player', leader: { playerId: id, ...rest } };
    }
    if (row.winnerName) return { kind: 'name', name: row.winnerName };
  }
  return null;
}

function placeNow(rule: PlaceRule, facts: RaceFacts): Standing {
  const teams = teamsOf(facts, teamsOnPlaces(finalPlaces(facts.contest), rule.from, rule.to));
  if (teams.length) return { kind: 'won', teams };
  // Only the first place says who is still in: for any other the same teams would be repeated.
  const running = rule.from === 1 && !finalPlaces(facts.contest).length ? stillIn(facts.contest, facts.outOfPlay) : null;
  const left = running ? [...facts.teams.values()].filter((t) => running.teamIds.includes(t.id)) : [];
  return running && left.length ? { kind: 'running', teams: left, of: running.of } : { kind: 'open' };
}

function leadersNow(rule: PrizeRule, facts: RaceFacts): Standing {
  if (!facts.model) return { kind: 'open' };
  if (rule.kind === 'statistic') return leading(statisticLeaders(facts.model, rule));
  const final = finalMatch(facts.contest);
  return final?.status === 'completed' ? leading(finalLeaders(facts.model, final.id)) : { kind: 'open' };
}
const leading = (leaders: Leader[]): Standing => (leaders.length ? { kind: 'leaders', leaders } : { kind: 'open' });

function standingOf(rule: PrizeRule | null, rows: readonly PrizeRow[], facts: RaceFacts): Standing {
  const winner = named(rows, facts);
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
