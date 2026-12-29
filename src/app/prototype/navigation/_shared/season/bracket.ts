// A bracket's shape without React (WP-83): every match in its column, left to right in time, and its
// height in slots, so that a match stands level with the matches its teams come from and the lines
// between them stay short. Single elimination: the rounds, then the final (the match for third place
// under it). Double elimination: the upper bracket above, the lower below, the upper rounds spread
// over the lower's columns, the grand final after both. A wild card round comes first.

import { t } from '../text';
import type { Season, SeasonMatch } from './season';

export type Section = 'upper' | 'lower' | 'wildcard' | 'final' | 'third';
type M = Pick<SeasonMatch, 'id' | 'side' | 'round' | 'position' | 'nextWinner'>;

export interface Placed { id: string; section: Section; col: number; /** Middle of the card, in slots from the top of the bracket. */ y: number }
export interface Heading { col: number; band: 'upper' | 'lower'; text: string }
export interface Shape {
  placed: Placed[];
  cols: number;
  /** Slots of the upper (or only) band, then of the lower one. */
  upper: number;
  lower: number;
  headings: Heading[];
  /** The band names of a double bracket ("Górna drabinka", "Dolna drabinka"), none for a single one. */
  bands: boolean;
  /** Winner lines: from a match to the match its winner plays next. */
  links: { from: string; to: string }[];
}

export function sectionOf(m: Pick<M, 'side' | 'nextWinner'>): Section {
  if (m.side === 'third_place') return 'third';
  if (m.side === 'lower') return 'lower';
  if (m.side === 'wildcard') return 'wildcard';
  if (m.side === 'final' || m.side === 'grand_final' || !m.nextWinner) return 'final';
  return 'upper';
}

/** A single bracket's round by how many matches it has: "Półfinały", "Ćwierćfinały", "1/8 finału". */
export function singleName(count: number, round: number): string {
  if (count === 1) return t('standings.theFinal');
  if (count === 2) return t('standings.semis');
  if (count === 4) return t('standings.quarters');
  if (count === 8) return t('standings.eighths');
  return t('standings.round', { n: round });
}

export function bracketShape(matches: readonly M[]): Shape {
  const by = (s: Section) => matches.filter((m) => sectionOf(m) === s);
  const rounds = (s: Section) => [...new Set(by(s).map((m) => m.round))].sort((a, b) => a - b);
  const U = rounds('upper');
  const L = rounds('lower');
  const W = rounds('wildcard');
  const double = L.length > 0;
  const lead = W.length;

  // Columns.
  const col = new Map<string, number>();
  const upperCol = (i: number) => (double ? lead + (U.length > 1 ? Math.round((i * (L.length - 1)) / (U.length - 1)) : 0) : lead + i);
  for (const m of by('wildcard')) col.set(m.id, W.indexOf(m.round));
  for (const m of by('upper')) col.set(m.id, upperCol(U.indexOf(m.round)));
  for (const m of by('lower')) col.set(m.id, lead + L.indexOf(m.round));
  const last = Math.max(lead - 1, ...[...col.values()]);
  const finalCol = last + 1;
  for (const m of [...by('final'), ...by('third')]) col.set(m.id, finalCol);

  // Heights: the first matches of a band one under another, every later one level with the matches
  // of its band that feed it (their middle), a wild card level with the match it feeds.
  const y = new Map<string, number>();
  const feeders = (m: M, within: Section) => matches.filter((x) => x.nextWinner?.matchId === m.id && sectionOf(x) === within);
  const band = (s: 'upper' | 'lower', offset: number): number => {
    const list = by(s).sort((a, b) => a.round - b.round || a.position - b.position);
    let next = 0;
    for (const m of list) {
      const f = feeders(m, s).filter((x) => y.has(x.id));
      if (f.length) y.set(m.id, f.reduce((n, x) => n + y.get(x.id)!, 0) / f.length);
      else y.set(m.id, offset + next++ + 0.5);
    }
    return next;
  };
  const upper = band('upper', 0);
  const lower = double ? band('lower', upper) : 0;
  for (const m of by('wildcard')) {
    const to = m.nextWinner ? y.get(m.nextWinner.matchId) : undefined;
    y.set(m.id, to ?? upper + lower + 0.5);
  }
  // Wild cards that feed the same match stand one under another around it.
  const seen = new Map<number, number>();
  for (const m of by('wildcard').sort((a, b) => a.position - b.position)) {
    const k = y.get(m.id)!;
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    if (n) y.set(m.id, k + n * 1);
  }
  const finals = by('final');
  for (const m of finals) {
    const f = matches.filter((x) => x.nextWinner?.matchId === m.id && y.has(x.id));
    y.set(m.id, f.length ? f.reduce((n, x) => n + y.get(x.id)!, 0) / f.length : upper / 2);
  }
  for (const m of by('third')) y.set(m.id, Math.min((y.get(finals[0]?.id ?? '') ?? 0) + 1.25, upper + lower - 0.5));

  // Headings over the columns.
  const headings: Heading[] = [];
  if (double) {
    U.forEach((r, i) => headings.push({ col: upperCol(i), band: 'upper', text: i === U.length - 1 ? t('standings.upperFinal') : t('standings.round', { n: r }) }));
    L.forEach((r, i) => headings.push({ col: lead + i, band: 'lower', text: i === L.length - 1 ? t('standings.lowerFinal') : t('standings.round', { n: r }) }));
  } else {
    U.forEach((r, i) => headings.push({ col: lead + i, band: 'upper', text: singleName(by('upper').filter((m) => m.round === r).length, r) }));
  }
  if (W.length) headings.push({ col: 0, band: double ? 'lower' : 'upper', text: t('standings.wildcard') });
  if (finals.length) headings.push({ col: finalCol, band: 'upper', text: double ? t('standings.grandFinal') : t('standings.theFinal') });

  const ids = new Set(matches.map((m) => m.id));
  return {
    placed: matches.map((m) => ({ id: m.id, section: sectionOf(m), col: col.get(m.id) ?? 0, y: y.get(m.id) ?? 0 })),
    cols: finalCol + (finals.length || by('third').length ? 1 : 0),
    upper, lower, headings, bands: double,
    links: matches.flatMap((m) => (m.nextWinner && ids.has(m.nextWinner.matchId) ? [{ from: m.id, to: m.nextWinner.matchId }] : [])),
  };
}

/** The bracket before the draw: its matches in their places, without teams, dates or results. */
export function bracketToCome(season: Season): SeasonMatch[] {
  return season.world.matches.filter((m) => m.stageKind === 'bracket').sort((a, b) => a.round - b.round || a.position - b.position).map((m): SeasonMatch => ({
    ...m, a: null, b: null, at: null, scoreA: null, scoreB: null, winnerId: null, forfeit: false, games: [], status: m.bye ? 'bye' : 'upcoming',
  }));
}

/**
 * Who a semifinal slot of the LAN waits for: the seeded group's first two and the qualifier final's first
 * two, crossed (1 with 4, 2 with 3), and the team itself once its place is certain.
 */
export function lanSeed(season: Season, m: Pick<SeasonMatch, 'side' | 'round' | 'position' | 'nextWinner'>, side: 'a' | 'b'): { text: string; teamId: string | null } | null {
  if (!season.has.lan || !m.nextWinner) return null;
  const place = m.position === 1 ? (side === 'a' ? 1 : 4) : side === 'a' ? 2 : 3;
  const view = season.lan;
  const sure = view?.sim.placements.find((p) => p.lan && p.place === place && p.round <= view.after)?.teamId ?? null;
  return { text: t(place <= 2 ? 'standings.fromSeeded' : 'standings.fromFinal', { n: place <= 2 ? place : place - 2 }), teamId: sure };
}
