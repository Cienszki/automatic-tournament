// The cut: a tournament's rows as they stood at a moment. Nothing in the result knows what happened
// after it: later sign-ups, the draw when it was later, later results, games, performances,
// stand-in and reschedule answers, penalties, pick'em and fantasy entries are gone, and the match
// being played is `live` with the games it has finished. Pure: rows in, rows out, same ids.
//
// The rules are the prototype's (src/app/prototype/navigation/_shared/season/cut.ts): a Swiss
// round is known once the round before it is over, a bracket slot once its feeder and every
// earlier stage are; sign-ups, the draw and the stage's end follow the same dates (story.ts).

import { matchSlugs } from '../../src/features/schedule';
import type { GameRow, MatchRow, Rows, StageRow, TournamentRows } from './rows';
import type { Story } from './story';

export type MatchState = 'upcoming' | 'live' | 'done' | 'bye';

const iso = (ms: number) => new Date(ms).toISOString();
const notAfter = (d: Date | null | undefined, at: number) => d === null || d === undefined || d.getTime() <= at;

/** What the moment knows about pairings: Swiss rounds and bracket slots. */
function knowledge(rows: TournamentRows, story: Story, at: number) {
  const position = new Map(rows.stages.map((s) => [s.id, s.position]));
  const kind = new Map(rows.stages.map((s) => [s.id, s.kind]));
  const stageEnd = new Map<number, number>();
  for (const m of rows.matches) {
    if (m.status === 'bye') continue;
    const p = position.get(m.stageId) ?? 0;
    stageEnd.set(p, Math.max(stageEnd.get(p) ?? 0, story.matches.get(m.id)!.end));
  }
  const stagesBeforeDone = (m: MatchRow) => [...stageEnd].every(([p, end]) => p >= (position.get(m.stageId) ?? 0) || end <= at);
  const roundEnd = new Map<string, number>();
  for (const m of rows.matches) {
    if (kind.get(m.stageId) !== 'swiss' || m.status === 'bye' || m.kind === 'tiebreak') continue;
    const k = `${m.stageId}:${m.round}`;
    roundEnd.set(k, Math.max(roundEnd.get(k) ?? 0, story.matches.get(m.id)!.end));
  }
  const swissKnown = (m: MatchRow) => m.round <= 1 || (roundEnd.get(`${m.stageId}:${m.round - 1}`) ?? 0) <= at;
  const feeders = new Map<string, string>();
  for (const m of rows.matches) {
    if (m.nextWinnerMatchId && m.nextWinnerSlot) feeders.set(`${m.nextWinnerMatchId}:${m.nextWinnerSlot}`, m.id);
    if (m.nextLoserMatchId && m.nextLoserSlot) feeders.set(`${m.nextLoserMatchId}:${m.nextLoserSlot}`, m.id);
  }
  const slotKnown = (m: MatchRow, side: 'a' | 'b'): boolean => {
    const feeder = feeders.get(`${m.id}:${side}`);
    if (!feeder) return stagesBeforeDone(m);
    return story.matches.get(feeder)!.end <= at && stagesBeforeDone(m);
  };
  /** A tiebreak is played once the regular matches of its group (or stage) are over. */
  const regularEnd = new Map<string, number>();
  for (const m of rows.matches) {
    if (m.kind === 'tiebreak' || m.status === 'bye') continue;
    const k = m.groupId ?? m.stageId;
    regularEnd.set(k, Math.max(regularEnd.get(k) ?? 0, story.matches.get(m.id)!.end));
  }
  const tiebreakKnown = (m: MatchRow) => (regularEnd.get(m.groupId ?? m.stageId) ?? 0) <= at;
  return { kind, swissKnown, slotKnown, tiebreakKnown };
}

/** Each match's state at the moment; matches nobody knew of yet are left out. */
export function matchStates(rows: TournamentRows, story: Story, at: number): Map<string, MatchState> {
  const out = new Map<string, MatchState>();
  if (at < story.window.draw) return out;
  const { kind, swissKnown, tiebreakKnown } = knowledge(rows, story, at);
  for (const m of rows.matches) {
    if (kind.get(m.stageId) === 'swiss' && !swissKnown(m)) continue;
    if (m.kind === 'tiebreak' && !tiebreakKnown(m)) continue;
    // A rematch is arranged after the match it replaces.
    if (m.replacesMatchId && (story.matches.get(m.replacesMatchId)?.end ?? Infinity) > at) continue;
    const times = story.matches.get(m.id)!;
    // A match with no result in the data stays upcoming even when its date has passed; one that
    // is live in the data (a seed at its match day) is live from its start on.
    const state: MatchState = m.status === 'bye' ? 'bye'
      : m.status === 'live' ? (times.start <= at ? 'live' : 'upcoming')
      : m.status !== 'completed' ? 'upcoming'
      : times.end <= at ? 'done' : times.start <= at ? 'live' : 'upcoming';
    out.set(m.id, state);
  }
  return out;
}

/** Real games, and walkover games recorded by the moment (a walkover decided later is a later fact). */
function gamesKnownAt(m: MatchRow, story: Story, at: number): GameRow[] {
  return (story.gamesOf.get(m.id) ?? []).filter((g) => !g.isForfeit || story.games.get(g.id)!.start <= at);
}

/** A played match as it stood: without the walkovers recorded after the moment, its score from the games known then. */
function doneMatch(m: MatchRow, story: Story, at: number): MatchRow {
  const times = story.matches.get(m.id)!;
  const completedAt = m.completedAt && m.completedAt.getTime() > at ? new Date(times.end) : m.completedAt;
  const all = story.gamesOf.get(m.id) ?? [];
  const known = gamesKnownAt(m, story, at);
  if (known.length === all.length) return { ...m, completedAt };
  const won = (teamId: string | null) => known.filter((g) => (g.radiantWin ? g.radiantTeamId : g.direTeamId) === teamId).length;
  const scoreA = won(m.teamAId);
  const scoreB = won(m.teamBId);
  return {
    ...m, completedAt, scoreA, scoreB, winnerTeamId: scoreA > scoreB ? m.teamAId : scoreB > scoreA ? m.teamBId : null,
    forfeitTeamId: null, forfeitScope: null, forfeitReason: null,
  };
}

function cutMatch(m: MatchRow, state: MatchState, story: Story, at: number, slots: { a: boolean; b: boolean }): MatchRow {
  const times = story.matches.get(m.id)!;
  // A walkover game moves no date: only a real game says when the match was played.
  const played = (story.gamesOf.get(m.id) ?? []).some((g) => !g.isForfeit);
  const base: MatchRow = {
    ...m,
    teamAId: slots.a ? m.teamAId : null,
    teamBId: slots.b ? m.teamBId : null,
    // The date the match was really played at, where captains moved it without telling the site.
    scheduledAt: played && times.at !== null ? new Date(times.at) : m.scheduledAt,
    draftPenalties: m.draftPenalties.filter((p) => Date.parse(p.issuedAt) <= at),
  };
  if (state === 'done') return doneMatch(base, story, at);
  const open: MatchRow = {
    ...base, scoreA: null, scoreB: null, winnerTeamId: null, completedAt: null, forfeitTeamId: null, forfeitScope: null, forfeitReason: null,
  };
  if (state === 'bye') return { ...open, status: 'bye', ...(times.end <= at ? { scoreA: m.scoreA, scoreB: m.scoreB, winnerTeamId: m.winnerTeamId } : {}) };
  if (state === 'upcoming') return { ...open, status: m.status === 'void' ? 'void' : 'scheduled' };
  // Live: the games that are over.
  const over = (story.gamesOf.get(m.id) ?? []).filter((g) => story.games.get(g.id)!.end <= at && !g.isForfeit);
  const won = (teamId: string | null) => over.filter((g) => (g.radiantWin ? g.radiantTeamId : g.direTeamId) === teamId).length;
  return { ...open, status: 'live', scoreA: won(m.teamAId), scoreB: won(m.teamBId) };
}

/** A match keeps its address, except one whose teams nobody knew yet: it is a slot of the bracket at the moment. */
function withSlugs(matches: MatchRow[], source: TournamentRows): MatchRow[] {
  const before = new Map(source.matches.map((m) => [m.id, m]));
  const same = matches.filter((m) => m.slug && m.teamAId === before.get(m.id)!.teamAId && m.teamBId === before.get(m.id)!.teamBId);
  const slugs = matchSlugs(matches, { stages: source.stages, teams: source.teams, existing: new Map(same.map((m) => [m.id, m.slug!])) });
  return matches.map((m) => ({ ...m, slug: slugs.get(m.id)! }));
}

/** A stage's status and the parts of its state that were known at the moment. */
function cutStage(stage: StageRow, matches: MatchRow[], states: Map<string, MatchState>, at: number, drawn: boolean): StageRow {
  const mine = matches.filter((m) => m.stageId === stage.id && m.status !== 'bye');
  const status: StageRow['status'] = !drawn || !mine.length || mine.every((m) => states.get(m.id) === 'upcoming')
    ? 'planned' : mine.every((m) => states.get(m.id) === 'done' || m.status === 'void') ? 'complete' : 'active';
  const kept = new Set(matches.map((m) => m.id));
  const state = { ...stage.state };
  state.tieDecisions = state.tieDecisions.filter((d) => Date.parse(d.decidedAt) <= at);
  if (state.rounds) {
    state.rounds = state.rounds
      .filter((r) => drawn && r.pairings.every((p) => kept.has(p.matchId)))
      .map((r) => ({ ...r, status: r.pairings.every((p) => states.get(p.matchId) === 'done') ? 'complete' as const : 'committed' as const }));
    state.currentRound = state.rounds.length ? Math.max(...state.rounds.map((r) => r.round)) : 0;
  }
  if (state.lanQualifier) {
    const lq = state.lanQualifier;
    const decided = lq.decidedAt ? Date.parse(lq.decidedAt) <= at : false;
    state.lanQualifier = {
      groupA: drawn ? lq.groupA : [],
      ...(decided ? { advanced: lq.advanced, decidedAt: lq.decidedAt, decidedBy: lq.decidedBy } : {}),
    };
  }
  return { ...stage, status, state };
}

/** Whether a team was out at the moment: its last match is over and every stage it played is complete. */
function eliminatedAt(teamId: string, rows: TournamentRows, story: Story, states: Map<string, MatchState>, stages: StageRow[], at: number): boolean {
  const mine = rows.matches.filter((m) => m.teamAId === teamId || m.teamBId === teamId);
  if (mine.some((m) => (story.matches.get(m.id)?.end ?? Infinity) > at)) return false;
  const complete = new Set(stages.filter((s) => s.status === 'complete').map((s) => s.id));
  return mine.length > 0 && mine.every((m) => complete.has(m.stageId) && states.has(m.id));
}

/** Requests answered after the moment were still waiting at it. */
function standinAt(r: Rows<'standinRequests'>, at: number): Rows<'standinRequests'> {
  if (!notAfter(r.appealedAt, at)) {
    const status = r.status.startsWith('appeal') ? 'rejected' : r.status;
    r = { ...r, status, appealedAt: null, appealResolvedAt: null, appealResolvedBy: null, appealNote: null };
  } else if (!notAfter(r.appealResolvedAt, at)) {
    r = { ...r, status: 'appeal_pending', appealResolvedAt: null, appealResolvedBy: null };
  }
  if (!notAfter(r.respondedAt, at)) r = { ...r, status: 'pending', respondedAt: null, respondedBy: null, rejectionReason: null };
  return r;
}

export interface CutOptions {
  /** The rows of the source tournament. */
  rows: TournamentRows;
  story: Story;
  /** The moment, in the source's own time. */
  at: number;
}

type Cutting = CutOptions & { states: Map<string, MatchState>; teamIds: Set<string>; matchIds: Set<string> };

/** The matches known at the moment, as they stood, with their games and player lines. */
function cutResults({ rows, story, at }: CutOptions, states: Map<string, MatchState>) {
  const { slotKnown, kind } = knowledge(rows, story, at);
  const matches = rows.matches
    .filter((m) => states.has(m.id))
    .map((m) => {
      const bracket = kind.get(m.stageId) === 'bracket';
      return cutMatch(m, states.get(m.id)!, story, at, { a: !bracket || slotKnown(m, 'a'), b: !bracket || slotKnown(m, 'b') });
    });
  const matchIds = new Set(matches.map((m) => m.id));
  // Links to matches nobody knew of yet are dropped with them.
  for (const m of matches) {
    if (m.nextWinnerMatchId && !matchIds.has(m.nextWinnerMatchId)) Object.assign(m, { nextWinnerMatchId: null, nextWinnerSlot: null });
    if (m.nextLoserMatchId && !matchIds.has(m.nextLoserMatchId)) Object.assign(m, { nextLoserMatchId: null, nextLoserSlot: null });
  }
  const games = rows.games.filter((g) => {
    const state = states.get(g.matchId);
    if (state === 'done') return !g.isForfeit || story.games.get(g.id)!.start <= at;
    return state === 'live' && !g.isForfeit && story.games.get(g.id)!.end <= at;
  });
  const gameIds = new Set(games.map((g) => g.id));
  return { matches, matchIds, games, performances: rows.performances.filter((p) => gameIds.has(p.gameId)) };
}

/** Who had signed up, and their rosters: who had joined by then (a team's first players when it signed up), nobody yet gone. */
function cutPeople({ rows, story, at }: CutOptions, teams: Rows<'teams'>[], stages: StageRow[], states: Map<string, MatchState>) {
  const roster = new Map(teams.map((x) => [x.id, x.registeredAt.getTime()]));
  const members = rows.teamMembers
    .filter((m) => roster.has(m.teamId) && (m.joinedAt.getTime() <= at || m.joinedAt.getTime() <= roster.get(m.teamId)! + 3_600_000))
    .map((m) => (notAfter(m.leftAt, at) ? m : { ...m, leftAt: null, leftReason: null }));
  const active = new Set<string>();
  const teamMembers = [...members].sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime()).filter((m) => {
    if (m.leftAt || m.kind === 'coach' || !m.steamId64) return true;
    if (active.has(m.steamId64)) return false;
    active.add(m.steamId64);
    return true;
  });
  // A ban or an elimination decided later was not there yet.
  const asThen = teams.map((x) => {
    if (x.bannedAt && x.bannedAt.getTime() > at) return { ...x, status: 'verified' as const, bannedAt: null, bannedBy: null, banReason: null };
    if (x.status === 'eliminated' && !eliminatedAt(x.id, rows, story, states, stages, at)) return { ...x, status: 'verified' as const };
    return x;
  });
  const standinRegistrations = rows.standinRegistrations
    .filter((r) => r.createdAt.getTime() <= at)
    .map((r) => (notAfter(r.verifiedAt, at) ? r : { ...r, status: 'pending' as const, verifiedAt: null }));
  return { teams: asThen, teamMembers, standinRegistrations };
}

/** Stand-in requests made by then, answered only if answered by then. */
function cutStandins({ rows, at, teamIds, matchIds }: Cutting, memberIds: Set<string>, registered: Set<string>): Rows<'standinRequests'>[] {
  return rows.standinRequests
    .filter((r) => matchIds.has(r.matchId) && teamIds.has(r.teamId) && r.createdAt.getTime() <= at)
    .map((r) => standinAt(r, at))
    .map((r) => ({
      ...r,
      replacedMemberId: r.replacedMemberId && memberIds.has(r.replacedMemberId) ? r.replacedMemberId : null,
      standinRegistrationUserId: r.standinRegistrationUserId && registered.has(r.standinRegistrationUserId) ? r.standinRegistrationUserId : null,
    }));
}

/**
 * Reschedule requests: one waiting per match at most, the newest; a match whose new time was
 * agreed later still stood at its old time, with the proposal waiting. Changes `matches` in place.
 */
function cutReschedules({ rows, at, states, teamIds, matchIds }: Cutting, matches: MatchRow[]): Rows<'rescheduleRequests'>[] {
  const waiting = new Map<string, Rows<'rescheduleRequests'>>();
  const answered: Rows<'rescheduleRequests'>[] = [];
  for (const r of rows.rescheduleRequests.filter((x) => matchIds.has(x.matchId) && teamIds.has(x.teamId) && x.createdAt.getTime() <= at)) {
    const then = notAfter(r.respondedAt, at) ? r : { ...r, status: 'pending' as const, respondedAt: null, respondedBy: null };
    if (then.status !== 'pending') { answered.push(then); continue; }
    const before = waiting.get(r.matchId);
    if (before && before.createdAt > then.createdAt) answered.push({ ...then, status: 'cancelled' });
    else { if (before) answered.push({ ...before, status: 'cancelled' }); waiting.set(r.matchId, then); }
  }
  for (const m of matches) {
    if (states.get(m.id) !== 'upcoming') continue;
    const pending = waiting.get(m.id);
    if (pending) {
      m.scheduleState = 'proposed';
      const original = rows.rescheduleRequests.find((r) => r.id === pending.id);
      if (original?.status === 'approved' && pending.originalAt) m.scheduledAt = pending.originalAt;
    } else if (m.scheduleState === 'proposed') m.scheduleState = m.scheduledAt ? 'confirmed' : 'unscheduled';
  }
  return [...answered, ...waiting.values()];
}

/** The tournament row: its status and sign-up dates at the moment. */
const allPlayed = (rows: TournamentRows, states: Map<string, MatchState>) =>
  rows.matches.every((m) => m.status === 'bye' || m.status === 'void' || (m.status === 'completed' && states.get(m.id) === 'done'));

function cutTournament({ rows, story, at }: CutOptions, states: Map<string, MatchState>): TournamentRows['tournament'] {
  const { window } = story;
  const finished = allPlayed(rows, states);
  const reg = rows.tournament.settings.registration;
  return {
    ...rows.tournament,
    status: at < window.closes ? 'registration' : finished ? 'completed' : 'active',
    settings: {
      ...rows.tournament.settings,
      registration: { ...reg, enabled: at >= window.opens && at < window.closes, opensAt: iso(window.opens), closesAt: iso(window.closes) },
    },
  };
}

/** The organizer names the winner of a prize once everything is played. */
function cutPrizes(rows: TournamentRows, states: Map<string, MatchState>): TournamentRows['prizes'] {
  if (allPlayed(rows, states)) return rows.prizes;
  return rows.prizes.map((p) => ({ ...p, winnerTeamId: null, winnerSteamId64: null, winnerName: null }));
}

/**
 * The tournament's rows as they stood at `at`. Groups stay before the draw: they are the format
 * the organizer set up with the tournament (Tabela shows the format during sign-ups,
 * NAVIGATION.md section 10); only their teams come with the draw.
 */
export function cutAt(options: CutOptions): TournamentRows {
  const { rows, story, at } = options;
  const drawn = at >= story.window.draw;
  const signed = rows.teams.filter((x) => x.registeredAt.getTime() <= at || at >= story.window.closes);
  const teamIds = new Set(signed.map((x) => x.id));
  const states = matchStates(rows, story, at);
  const results = cutResults(options, states);
  const { matchIds } = results;
  const matches = withSlugs(results.matches, rows);
  const stages = rows.stages.map((s) => cutStage(s, matches, states, at, drawn));
  const people = cutPeople(options, signed, stages, states);
  const cutting: Cutting = { ...options, states, teamIds, matchIds };
  const memberIds = new Set(people.teamMembers.map((m) => m.id));
  const registered = new Set(people.standinRegistrations.map((r) => r.userId));
  const standinRequests = cutStandins(cutting, memberIds, registered);
  const rescheduleRequests = cutReschedules(cutting, matches);
  return {
    tournament: cutTournament(options, states),
    tournamentMembers: rows.tournamentMembers,
    stages,
    groups: rows.groups,
    teams: people.teams,
    groupTeams: drawn ? rows.groupTeams.filter((g) => teamIds.has(g.teamId)) : [],
    teamMembers: people.teamMembers,
    standinRegistrations: people.standinRegistrations,
    matches,
    games: results.games,
    performances: results.performances,
    matchCasters: rows.matchCasters.filter((c) => matchIds.has(c.matchId)),
    matchCoaches: rows.matchCoaches.filter((c) => matchIds.has(c.matchId) && teamIds.has(c.teamId) && c.assignedAt.getTime() <= at),
    standinRequests,
    rescheduleRequests,
    ignoredDotaMatches: rows.ignoredDotaMatches,
    announcements: rows.announcements.filter((a) => a.publishedAt.getTime() <= at),
    ruleSections: rows.ruleSections,
    ruleParagraphs: rows.ruleParagraphs,
    prizes: cutPrizes(rows, states),
    scrimSlots: rows.scrimSlots.filter((x) => teamIds.has(x.teamId) && x.createdAt.getTime() <= at),
    fantasyRounds: rows.fantasyRounds,
    fantasyLineups: rows.fantasyLineups.filter((x) => x.submittedAt.getTime() <= at && (x.teamId === null || teamIds.has(x.teamId))),
    pickemPicks: rows.pickemPicks.filter((x) => x.submittedAt.getTime() <= at),
  };
}

/** The live matches of a cut, for reports and checks. */
export const liveMatches = (rows: TournamentRows): MatchRow[] => rows.matches.filter((m) => m.status === 'live');
