// Search over everything of a tournament that has an address (NAVIGATION.md section 5). The server
// builds a small index per tournament (`buildSearchIndex`, served by /api/v1/search and loaded the
// first time search opens); the browser matches against it (`search`): without Polish marks, every
// word must match, the start of a name counts more than its middle. Ported from the prototype's
// `_shared/season/search.ts`, which searched the whole season in memory.

import type { Place } from './places';

export const SEARCH_GROUPS = ['sections', 'teams', 'players', 'matches', 'steps', 'stats', 'rules'] as const;
export type SearchGroup = (typeof SEARCH_GROUPS)[number];

export interface SearchItem {
  group: SearchGroup;
  title: string;
  /** A second line: a team's tag, a player's team, a match's date or score. */
  sub: string;
  place: Place;
  /** A crest or an avatar. */
  image?: string;
}

export interface SearchIndex {
  items: SearchItem[];
}

/** What the index is built from, already in words (the server translates and formats). */
export interface SearchSource {
  /** `sub`: another word for the same page. */
  sections: { place: Place; title: string; sub?: string }[];
  teams: { id: string; slug: string; name: string; tag: string | null; logoUrl: string | null }[];
  players: { teamId: string; slug: string; name: string }[];
  matches: { id: string; teamA: string | null; teamB: string | null; sub: string }[];
  steps: { place: Place; title: string; sub: string }[];
  statsPages: { id: string; title: string; blurb: string }[];
  rules: { id: string; title: string }[];
}

const LETTERS: Record<string, string> = { ł: 'l', Ł: 'l', ø: 'o', đ: 'd', ß: 'ss' };

/** Lower case without Polish marks and punctuation, for matching: "Żółw" and "zolw" are the same. */
export function fold(text: string): string {
  return text.replace(/[łŁøđß]/g, (c) => LETTERS[c]).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

/** The index of one tournament: sections, teams, players, matches, steps, stats pages, rules sections. */
export function buildSearchIndex(source: SearchSource): SearchIndex {
  const teamName = new Map(source.teams.map((t) => [t.id, t.name]));
  const teamSlug = new Map(source.teams.map((t) => [t.id, t.slug]));
  const teamLogo = new Map(source.teams.map((t) => [t.id, t.logoUrl]));
  const image = (url: string | null | undefined) => (url ? { image: url } : {});
  const items: SearchItem[] = [
    ...source.sections.map(({ place, title, sub = '' }): SearchItem => ({ group: 'sections', title, sub, place })),
    ...source.teams.map((t): SearchItem => ({ group: 'teams', title: t.name, sub: t.tag ?? '', place: { kind: 'team', id: t.slug }, ...image(t.logoUrl) })),
    ...source.players.flatMap((p): SearchItem[] => {
      const team = teamName.get(p.teamId);
      return team ? [{ group: 'players', title: p.name, sub: team, place: { kind: 'player', team: teamSlug.get(p.teamId)!, id: p.slug }, ...image(teamLogo.get(p.teamId)) }] : [];
    }),
    ...source.matches.flatMap((m): SearchItem[] => {
      const a = m.teamA ? teamName.get(m.teamA) : undefined;
      const b = m.teamB ? teamName.get(m.teamB) : undefined;
      return a && b ? [{ group: 'matches', title: `${a} – ${b}`, sub: m.sub, place: { kind: 'match', id: m.id }, ...image(teamLogo.get(m.teamA!)) }] : [];
    }),
    ...source.steps.map(({ place, title, sub }): SearchItem => ({ group: 'steps', title, sub, place })),
    ...source.statsPages.map((p): SearchItem => ({ group: 'stats', title: p.title, sub: p.blurb, place: { kind: 'stats-page', id: p.id } })),
    ...source.rules.map((r): SearchItem => ({ group: 'rules', title: r.title, sub: '', place: { kind: 'rules', section: r.id } })),
  ];
  return { items };
}

interface Entry { item: SearchItem; title: string; rest: string }

const prepared = new WeakMap<SearchIndex, Entry[]>();
function entriesOf(index: SearchIndex): Entry[] {
  let entries = prepared.get(index);
  if (!entries) {
    entries = index.items.map((item) => ({ item, title: ` ${fold(item.title)}`, rest: ` ${fold(item.sub)}` }));
    prepared.set(index, entries);
  }
  return entries;
}

function score(entry: Entry, parts: string[]): number {
  let total = 0;
  for (const part of parts) {
    if (entry.title.startsWith(` ${part}`)) total += 8;
    else if (entry.title.includes(` ${part}`)) total += 5;
    else if (entry.title.includes(part)) total += 2;
    else if (entry.rest.includes(` ${part}`)) total += 1;
    else return 0;
  }
  return total + 1 / entry.title.length;
}

/** Letters to add, take away, change or swap with a neighbour to make `a` into `b`; `most` + 1 when more. */
function distance(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let [older, old] = [[] as number[], Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    [older, old] = [old, row];
  }
  return Math.min(old[b.length], most + 1);
}

/** How many letters a typed word is away from a title's, whole or as far as it is typed; null when too many. */
function wordDistance(part: string, title: string[]): number | null {
  const most = /\d/.test(part) || part.length < 3 ? 0 : part.length < 6 ? 1 : 2;
  const best = Math.min(...title.flatMap((word) => [distance(part, word, most), distance(part, word.slice(0, part.length), most)]));
  return best <= most ? best : null;
}

/** The closest names when nothing matches (a typo), the closest first. A match only when two words are typed: one team's typo is that team. */
export function nearest(index: SearchIndex, query: string, count = 5): SearchItem[] {
  const parts = fold(query).split(' ').filter(Boolean);
  if (!parts.length) return [];
  return entriesOf(index).flatMap(({ item, title }) => {
    if (item.group === 'matches' && parts.length < 2) return [];
    const words = title.trim().split(' ').filter(Boolean);
    const far = words.length ? parts.map((part) => wordDistance(part, words)) : [null];
    return far.some((d) => d === null) ? [] : [{ item, far: far.reduce<number>((sum, d) => sum + d!, 0) }];
  }).sort((a, b) => a.far - b.far || SEARCH_GROUPS.indexOf(a.item.group) - SEARCH_GROUPS.indexOf(b.item.group)).slice(0, count).map((x) => x.item);
}

export interface SearchResult { group: SearchGroup; items: SearchItem[] }

/** Everything that matches, best first, in groups (the group of the best hit comes first). */
export function search(index: SearchIndex, query: string, perGroup = 6): SearchResult[] {
  const parts = fold(query).split(' ').filter(Boolean);
  if (!parts.length) return [];
  const hits = entriesOf(index).flatMap((entry) => { const s = score(entry, parts); return s ? [{ item: entry.item, s }] : []; }).sort((a, b) => b.s - a.s);
  const groups = new Map<SearchGroup, { best: number; items: SearchItem[] }>();
  for (const { item, s } of hits) {
    const g = groups.get(item.group) ?? { best: s, items: [] };
    if (g.items.length < perGroup) g.items.push(item);
    groups.set(item.group, g);
  }
  return [...groups]
    .sort(([a, x], [b, y]) => y.best - x.best || SEARCH_GROUPS.indexOf(a) - SEARCH_GROUPS.indexOf(b))
    .map(([group, { items }]) => ({ group, items }));
}
