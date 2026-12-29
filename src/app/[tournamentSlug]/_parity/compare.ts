// Test helper: the new pages' view models next to what the old pages showed, as a list of
// differences. Each has a kind; the test says which kinds are allowed and proves their causes.

import { describeMatch } from './describe-match';
import { shownDate, shownTime } from './expected-dates';
import type { OldCapture } from './old-capture';
import { oldDialog, type OldDialog, type OldGame, type OldPlayer } from './old-dialog';
import { oldSchedulePage, type OldCard, type OldSet } from './old-schedule';
import { oldTeamsPage } from './old-teams';
import { getHeroName } from '@/lib/hero-mapping';
import type { MatchDetail, PlayerLine } from '@/features/schedule/domain/match-detail';
import type { ScheduleView, Season, SeasonMatch, Step } from '@/features/schedule';
import { longDay, timeWords } from '@/features/schedule/domain/words';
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

/** Everything the new Terminarz lists. */
export const listed = (view: ScheduleView): SeasonMatch[] => view.steps.flatMap((s) => s.matches);

/** The step of the new page that shows what an old set showed; null where the old sets were cuts of five matches. */
function stepOfSet(view: ScheduleView, set: OldSet): Step | null | undefined {
  if (view.season.format === 'mmr-limited') return null;
  const [round, day] = set.key.split('/');
  if (round === 'playoffs') return view.steps.find((s) => s.key === (day ? `playoffs-${day}` : 'lan'));
  return view.steps.find((s) => [`round-${round}`, `round-${round}-matchday-${day}`, `matchday-${day}`].includes(s.key));
}

export function compareSchedule(capture: OldCapture, view: ScheduleView): Difference[] {
  const out: Difference[] = [];
  const old = oldSchedulePage(capture);
  const shown = new Map(listed(view).map((m) => [m.id, m]));
  const push = (kind: string, card: OldCard, a: unknown, b: unknown) => {
    if (!same(a, b)) out.push({ kind, what: describeMatch(capture, card), id: card.id, old: a, now: b });
  };
  const oldIds = new Set(old.flatMap((s) => s.cards).map((c) => c.id));
  for (const m of shown.values()) if (!oldIds.has(m.id)) out.push({ kind: 'match added', what: m.slug, id: m.id, old: null, now: [m.status, m.at] });
  for (const set of old) {
    const step = stepOfSet(view, set);
    const byes = step?.byes.map((id) => view.season.teams.get(id)?.name) ?? [];
    if (!same(set.byeTeams ?? [], byes)) out.push({ kind: 'bye teams', what: set.key, id: set.key, old: set.byeTeams, now: byes });
    for (const card of set.cards) {
      if (step !== null && shown.has(card.id)) push('match step', card, true, step?.ids.includes(card.id) ?? false);
      compareCard(card, shown.get(card.id), view.season, push);
    }
  }
  return out;
}

function compareCard(card: OldCard, n: SeasonMatch | undefined, season: Season, push: (kind: string, card: OldCard, a: unknown, b: unknown) => void): void {
  push('match missing', card, true, n !== undefined);
  if (!n) return;
  const team = (id: string | null) => season.teams.get(id ?? '');
  push('match teams', card, card.teams, [n.a, n.b]);
  push('match team names', card, card.names, [team(n.a)?.name, team(n.b)?.name]);
  push('match team logos', card, card.logos.map((l) => l.replace(/\?.*/, '')), [n.a, n.b].map((id) => (team(id)?.logoUrl ?? '').replace(/\?.*/, '')));
  push('match status', card, ({ live: 'live', completed: 'done' } as Record<string, string>)[card.status] ?? 'upcoming', n.status);
  push('match score', card, card.score, n.scoreA === null ? null : [n.scoreA, n.scoreB]);
  push('match length', card, card.bestOf, n.scoreA === null ? n.bestOf : null);
  push('match date', card, card.at, n.at);
  // The words on the line are its moment in Polish time, however the date itself compares.
  push('match shown date', card, n.at === null ? null : shownDate(n.at), n.at === null ? null : longDay(n.at, season));
  push('match shown time', card, n.at === null ? null : shownTime(n.at), n.at === null ? null : timeWords(n.at, season));
  push('match in the playoffs', card, card.playoff !== null, n.bracket !== null);
}

const newLine = (p: PlayerLine) => ({
  steam: p.steamId64, name: p.nickname, role: p.role === 'guest' ? 'unknown' : p.role, replaces: p.replaces, hero: getHeroName(p.heroId as number),
  line: `${p.kills}/${p.deaths}/${p.assists}`,
});
/** Players level on kills and assists have no order of their own. */
const sortedLines = (list: object[]) => list.map((x) => JSON.stringify(x)).sort();
const played = (p: OldPlayer | ReturnType<typeof newLine>) => ({ hero: p.hero, line: p.line });

export function compareDialog(capture: OldCapture, card: OldCard, n: SeasonMatch, detail: MatchDetail, options: { asScoped?: boolean } = {}): Difference[] {
  const old = oldDialog(capture, card, options);
  const out: Difference[] = [];
  const what = describeMatch(capture, card);
  const push = (kind: string, a: unknown, b: unknown, suffix = '', player?: string) => {
    if (!same(a, b)) out.push({ kind, what: what + suffix, id: card.id, old: a, now: b, ...(player ? { player } : {}) });
  };
  push('dialog length', old.bestOf, n.bestOf);
  push('dialog penalties', old.penalties, detail.penalties);
  // The old dialog named the casters of a match to come only; the window keeps them.
  if (old.casters.length) push('dialog casters', old.casters, detail.casters.map((c) => c.name));
  const order = (list: OldDialog['standins']) => list.map((s) => [s.teamId, s.nickname, s.replaces, [...s.games].sort()].join('|')).sort();
  push('dialog stand-ins', order(old.standins), card.status === 'completed' ? order(detail.standins) : []);
  compareRosters(old, n, detail, push);
  const real = (list: OldGame[]) => list.filter((g) => !g.forfeit).map((g) => g.id).sort();
  const games = card.status === 'completed' ? detail.games : [];
  const mine = games.filter((g) => !g.forfeit);
  push('dialog games', real(old.games), mine.map((g) => String(g.dotaMatchId)).sort());
  const winners = (list: ('a' | 'b' | null)[]) => [...list].sort();
  const sideOf = (teamId: string | null) => (teamId === null ? null : teamId === n.a ? 'a' as const : teamId === n.b ? 'b' as const : null);
  push('dialog forfeited games', winners(old.games.filter((g) => g.forfeit).map((g) => (g.winnerIsA ? 'a' : 'b'))), winners(games.filter((g) => g.forfeit).map((g) => sideOf(g.winnerTeamId))));
  for (const g of old.games.filter((x) => !x.forfeit)) {
    const m = mine.find((x) => String(x.dotaMatchId) === g.id);
    if (!m) continue;
    const suffix = `, game ${m.number} (${g.id})`;
    push('game length', g.duration, m.durationSeconds ?? 0, suffix);
    // Nobody who played is missing, whatever side the old documents put them on.
    push('game players captured', g.captured, [...m.a.players, ...m.b.players].map((p) => `${p.kills}/${p.deaths}/${p.assists}`).sort(), suffix);
    push('game winner', g.winnerIsA ? 'a' : 'b', sideOf(m.winnerTeamId), suffix);
    for (const side of ['a', 'b'] as const) {
      const [o, p] = [g[side], m[side].players.map(newLine)];
      push('game lines', sortedLines(o.map(played)), sortedLines(p.map(played)), suffix);
      for (const x of o) {
        const y = p.find((q) => same(played(q), played(x)));
        if (!y) continue;
        const who = [`${suffix}, ${y.name} (Steam ${y.steam})`, y.steam] as const;
        push('game player name', x.name, y.name, ...who);
        push('game player role', x.role, y.role, ...who);
        push('game player replaced', x.replaces, y.replaces, ...who);
      }
    }
  }
  const gameOrder = old.games.filter((g) => !g.forfeit).map((g) => g.id);
  push('game order', gameOrder, mine.map((g) => String(g.dotaMatchId)).filter((id) => gameOrder.includes(id)));
  return out;
}

function compareRosters(old: OldDialog, n: SeasonMatch, detail: MatchDetail, push: (kind: string, a: unknown, b: unknown) => void): void {
  // The old dialog showed the rosters of a match to come only.
  if (!old.rosters) return;
  for (const side of ['a', 'b'] as const) {
    const [was, now] = [old.rosters[side], detail.rosters[n[side] ?? ''] ?? []];
    push('dialog roster', was.map((p) => [p.name, ROLES[p.role] ?? null, p.mmr]), now.map((p) => [p.nickname, p.position, p.mmr]));
    push('dialog roster stand-ins', was.map((p) => [...p.standins].sort()), now.map((p) => p.standins.map((s) => s.nickname).sort()));
  }
}

export type { OldSet };
