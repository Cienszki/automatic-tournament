// Test helper: the new pages' view models next to what the old pages showed, as a list of
// differences. Each has a kind; the test says which kinds are allowed and proves their causes.

import { describeMatch } from './describe-match';
import { calendarLabel, shownDate, shownTime } from './expected-dates';
import type { OldCapture } from './old-capture';
import { oldDialog, type OldDialog, type OldGame, type OldPlayer } from './old-dialog';
import { oldSchedulePage, type OldCard, type OldSet } from './old-schedule';
import { oldTeamsPage } from './old-teams';
import type { MatchDetail, PlayerLine } from '@/features/schedule/domain/match-detail';
import type { Card, Schedule } from '@/features/schedule';
import type { TeamListItem } from '@/features/teams';

export interface Difference {
  kind: string;
  /** The thing in words: a team, or a match by stage, teams, date and score. */
  what: string;
  /** Its id, so the test can look the cause up; never printed alone. */
  id: string;
  /** The account, for a difference about one player. */
  player?: string;
  old: unknown;
  now: unknown;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const ROLES: Record<string, string | null> = {
  Carry: 'carry', Mid: 'mid', Offlane: 'offlane', 'Soft Support': 'soft_support', 'Hard Support': 'hard_support',
};

export function compareTeams(capture: OldCapture, teams: readonly TeamListItem[]): Difference[] {
  const old = oldTeamsPage(capture);
  const out: Difference[] = [];
  if (!same(old.map((x) => x.id), teams.map((x) => x.id))) out.push({ kind: 'team order', what: capture.slug, id: capture.slug, old: old.map((x) => x.name), now: teams.map((x) => x.name) });
  for (const o of old) {
    const n = teams.find((x) => x.id === o.id);
    const check = (kind: string, a: unknown, b: unknown) => {
      if (!same(a, b)) out.push({ kind, what: o.name, id: o.id, old: a, now: b });
    };
    check('team missing', true, n !== undefined);
    if (!n) continue;
    check('team name', o.name, n.name);
    check('team logo', o.logoUrl, n.logoUrl ?? '');
    check('team status badge', o.status, ['pending', 'rejected', 'warning', 'banned'].includes(n.status) ? n.status : null);
    check('team Discord name', o.discord, n.captainDiscord);
    check('team players', o.players.map(([name, role]) => [name, ROLES[role] ?? null]), n.players.map((p) => [p.nickname, p.position]));
    check('team badge', o.badge, n.group ? `#${n.group.place} ${n.group.name}` : null);
    check('team form', o.form, n.form);
    check('team rank', o.ranking, n.group?.place ?? null);
  }
  for (const n of teams) if (!old.some((o) => o.id === n.id)) out.push({ kind: 'team added', what: n.name, id: n.id, old: null, now: n.name });
  return out;
}

/** The new page's cards in the same sets as the old page's. */
export function newSets(schedule: Schedule): { key: string; cards: Card[]; byeTeams?: string[] }[] {
  const { layout } = schedule;
  if (layout.format === 'league') {
    return layout.rounds.flatMap((r) => r.matchdays.flatMap((d) => d.columns.map((c) => ({ key: `${r.number ?? 'playoffs'}/${d.number}/${c.id}`, cards: c.cards }))));
  }
  if (layout.format === 'swiss') return layout.rounds.map((r) => ({ key: String(r.number ?? 'playoffs'), cards: r.cards, byeTeams: r.byeTeams }));
  return layout.columns.map((c, i) => ({ key: String(i), cards: c.cards }));
}

/** The label above each calendar column, for a visitor in Poland. */
function compareLabels(schedule: Schedule): Difference[] {
  if (schedule.layout.format !== 'mmr-limited') return [];
  return schedule.layout.columns.flatMap((c, i) => {
    const expected = calendarLabel(c.cards[0].at!, c.cards[c.cards.length - 1].at!);
    return expected === c.label ? [] : [{ kind: 'column label', what: `column ${i + 1}`, id: String(i), old: expected, now: c.label }];
  });
}

const tie = (card: { at: number | null; id: string }) => [card.at, card.id].join();

export function compareSchedule(capture: OldCapture, schedule: Schedule): Difference[] {
  const out: Difference[] = compareLabels(schedule);
  const old = oldSchedulePage(capture);
  const now = newSets(schedule);
  const cards = new Map(now.flatMap((s) => s.cards).map((c) => [c.id, c]));
  const push = (kind: string, card: OldCard, a: unknown, b: unknown) => {
    if (!same(a, b)) out.push({ kind, what: describeMatch(capture, card), id: card.id, old: a, now: b });
  };
  if (!same(old.map((s) => s.key), now.map((s) => s.key))) out.push({ kind: 'schedule sets', what: capture.slug, id: capture.slug, old: old.map((s) => s.key), now: now.map((s) => s.key) });
  const oldIds = new Set(old.flatMap((s) => s.cards).map((c) => c.id));
  for (const c of cards.values()) if (!oldIds.has(c.id)) out.push({ kind: 'match added', what: c.id, id: c.id, old: null, now: c });
  for (const set of old) {
    const mine = now.find((s) => s.key === set.key);
    if (!same(set.byeTeams ?? [], mine?.byeTeams ?? [])) out.push({ kind: 'bye teams', what: set.key, id: set.key, old: set.byeTeams, now: mine?.byeTeams });
    if (mine && !same(set.cards.map((c) => c.id).sort(), mine.cards.map((c) => c.id).sort())) {
      out.push({ kind: 'set content', what: `${capture.slug} ${set.key}`, id: set.key, old: set.cards.map(tie), now: mine.cards.map(tie) });
    } else if (mine && !same(set.cards.map((c) => c.id), mine.cards.map((c) => c.id))) {
      out.push({ kind: 'set order', what: `${capture.slug} ${set.key}`, id: set.key, old: set.cards.map(tie), now: mine.cards.map(tie) });
    }
    for (const card of set.cards) compareCard(card, cards.get(card.id), schedule, push);
  }
  return out;
}

function compareCard(card: OldCard, n: Card | undefined, schedule: Schedule, push: (kind: string, card: OldCard, a: unknown, b: unknown) => void): void {
  push('match missing', card, true, n !== undefined);
  if (!n) return;
  const team = (id: string | null) => (id ? schedule.teams[id] : undefined);
  push('match teams', card, card.teams, [n.a, n.b]);
  push('match team names', card, card.names, [team(n.a)?.name, team(n.b)?.name]);
  push('match team logos', card, card.logos.map((l) => l.replace(/\?.*/, '')), [n.a, n.b].map((id) => (team(id)?.logoUrl ?? '').replace(/\?.*/, '')));
  push('match status', card, ['live', 'completed'].includes(card.status) ? card.status : 'scheduled', n.status);
  push('match score', card, card.score, n.status === 'scheduled' ? null : [n.scoreA, n.scoreB]);
  push('match length', card, card.bestOf, n.status === 'scheduled' ? n.bestOf : null);
  push('match date', card, card.at, n.at);
  // The words on the card are its moment in Polish time, however the date itself compares.
  push('match shown date', card, n.at === null ? null : shownDate(n.at), n.date);
  push('match shown time', card, n.at === null ? null : shownTime(n.at), n.time);
  push('match playoff badge', card, card.playoff, n.playoff ?? null);
}

const newLine = (p: PlayerLine) => ({
  steam: p.steamId64, name: p.nickname, role: p.role === 'guest' ? 'unknown' : p.role, replaces: p.replaces, mmr: p.mmr, hero: p.hero,
  line: `${p.kills}/${p.deaths}/${p.assists}`, perMinute: p.gpm > 0 ? `${p.gpm}/${p.xpm}` : null,
});
/** Players level on kills and assists have no order of their own. */
const sortedLines = (list: object[]) => list.map((x) => JSON.stringify(x)).sort();
const played = (p: OldPlayer | ReturnType<typeof newLine>) => ({ hero: p.hero, line: p.line, perMinute: p.perMinute });

export function compareDialog(capture: OldCapture, card: OldCard, n: Card, detail: MatchDetail, options: { asScoped?: boolean } = {}): Difference[] {
  const old = oldDialog(capture, card, options);
  const out: Difference[] = [];
  const what = describeMatch(capture, card);
  const push = (kind: string, a: unknown, b: unknown, suffix = '', player?: string) => {
    if (!same(a, b)) out.push({ kind, what: what + suffix, id: card.id, old: a, now: b, ...(player ? { player } : {}) });
  };
  push('dialog length', old.bestOf, n.bestOf);
  push('dialog penalties', old.penalties, detail.penalties);
  push('dialog casters', old.casters, detail.casters.map((c) => c.name));
  const order = (list: OldDialog['standins']) => list.map((s) => [s.teamId, s.nickname, s.replaces, [...s.games].sort()].join('|')).sort();
  push('dialog stand-ins', order(old.standins), card.status === 'completed' ? order(detail.standins) : []);
  compareRosters(old, detail, push);
  const real = (list: OldGame[]) => list.filter((g) => !g.forfeit).map((g) => g.id).sort();
  const mine = detail.games.filter((g) => !g.forfeit);
  push('dialog games', real(old.games), mine.map((g) => String(g.dotaMatchId)).sort());
  const winners = (list: ('a' | 'b' | null)[]) => [...list].sort();
  const sideOf = (teamId: string | null) => (teamId === null ? null : teamId === n.a ? 'a' as const : teamId === n.b ? 'b' as const : null);
  push('dialog forfeited games', winners(old.games.filter((g) => g.forfeit).map((g) => (g.winnerIsA ? 'a' : 'b'))), winners(detail.games.filter((g) => g.forfeit).map((g) => sideOf(g.winnerTeamId))));
  for (const g of old.games.filter((x) => !x.forfeit)) {
    const m = mine.find((x) => String(x.dotaMatchId) === g.id);
    if (!m) continue;
    const suffix = `, game ${m.number} (${g.id})`;
    push('game length', g.duration, m.durationSeconds ?? 0, suffix);
    // Nobody who played is missing, whatever side the old documents put them on.
    push('game players captured', g.captured, [...m.a, ...m.b].map((p) => `${p.kills}/${p.deaths}/${p.assists}`).sort(), suffix);
    push('game winner', g.winnerIsA ? 'a' : 'b', sideOf(m.winnerTeamId), suffix);
    for (const side of ['a', 'b'] as const) {
      const [o, p] = [g[side], m[side].map(newLine)];
      push('game lines', sortedLines(o.map(played)), sortedLines(p.map(played)), suffix);
      for (const x of o) {
        const y = p.find((q) => same(played(q), played(x)));
        if (!y) continue;
        const who = [`${suffix}, ${y.name} (Steam ${y.steam})`, y.steam] as const;
        push('game player name', x.name, y.name, ...who);
        push('game player role', x.role, y.role, ...who);
        push('game player replaced', x.replaces, y.replaces, ...who);
        push('game player MMR', x.mmr, y.mmr, ...who);
      }
    }
  }
  const gameOrder = old.games.filter((g) => !g.forfeit).map((g) => g.id);
  push('game order', gameOrder, mine.map((g) => String(g.dotaMatchId)).filter((id) => gameOrder.includes(id)));
  return out;
}

function compareRosters(old: OldDialog, detail: MatchDetail, push: (kind: string, a: unknown, b: unknown) => void): void {
  for (const side of ['a', 'b'] as const) {
    push('dialog roster', old.rosters?.[side].map((p) => [p.name, ROLES[p.role] ?? null, p.mmr]) ?? null, detail.rosters?.[side].map((p) => [p.nickname, p.position, p.mmr]) ?? null);
    push('dialog roster stand-ins', old.rosters?.[side].map((p) => [...p.standins].sort()) ?? null, detail.rosters?.[side].map((p) => p.standins.map((s) => s.nickname).sort()) ?? null);
  }
}

export type { OldSet };
