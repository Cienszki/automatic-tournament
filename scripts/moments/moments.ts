// The moments of a season, chosen per tournament from its own data: sign-ups with some teams in,
// the draw about to be published, the middle of the first stage, a match day with one match in
// progress, the playoffs before the final is decided, and the end. A moment the data does not
// reach (no playoff stage, a season that has not finished) is refused with the reason, so the
// tool never writes a copy that pretends. Pure.
//
// Ported from the prototype's fixtures/moments.ts; the match day is stricter here (exactly one
// match live, with a game won and the next under way, and other matches that day before and after).

import type { MatchRow, TournamentRows } from './rows';
import { HOUR, MINUTE, type Story } from './story';

export const MOMENTS = ['registration', 'draw', 'stage', 'matchday', 'playoffs', 'finished'] as const;
export type MomentName = (typeof MOMENTS)[number];
export const isMomentName = (value: string): value is MomentName => (MOMENTS as readonly string[]).includes(value);

/** Thrown when a tournament's data has no such moment; the message says why. */
export class MomentUnavailable extends Error {}

export interface LiveChoice {
  matchId: string;
  /** Games of the live match that are over at the moment. */
  gamesOver: number;
}

export interface Moment {
  name: MomentName | 'date';
  /** In the source's own time. */
  at: number;
  /** Matchday only: the match being played. */
  live?: LiveChoice;
}

const real = (rows: TournamentRows, story: Story, m: MatchRow) =>
  m.status === 'completed' && (story.gamesOf.get(m.id) ?? []).some((g) => !g.isForfeit);

function firstStage(rows: TournamentRows): MatchRow[] {
  const first = [...rows.stages].sort((a, b) => a.position - b.position)[0];
  return first ? rows.matches.filter((m) => m.stageId === first.id && m.status !== 'bye') : [];
}

const liveAt = (rows: TournamentRows, story: Story, at: number) => rows.matches.filter((m) => {
  if (m.status !== 'completed') return false;
  const t = story.matches.get(m.id)!;
  return t.start <= at && t.end > at;
});

const dayKey = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);

function registrationMoment(rows: TournamentRows, story: Story): number {
  const { opens, closes } = story.window;
  const signed = rows.teams.map((t) => t.registeredAt.getTime()).filter((t) => t < closes).sort((a, b) => a - b);
  if (signed.length < 2) {
    throw new MomentUnavailable(`fewer than two teams signed up before sign-ups closed (${new Date(closes).toISOString()}), so there is no moment with some teams in`);
  }
  // About three in five of them in, and at least one still to come.
  const k = Math.min(Math.max(2, Math.ceil(signed.length * 0.6)), signed.length - 1 || 1);
  return Math.min(Math.max(signed[k - 1] + MINUTE, opens + MINUTE), closes - HOUR);
}

function drawMoment(story: Story): number {
  const { closes, draw } = story.window;
  if (draw - closes < 20 * MINUTE) throw new MomentUnavailable('the first match was played too soon after sign-ups closed for a moment between them');
  return closes + Math.round((draw - closes) / 2);
}

/** About the middle of the first stage, between matches. */
function stageMoment(rows: TournamentRows, story: Story): number {
  const list = firstStage(rows).filter((m) => real(rows, story, m)).sort((a, b) => story.matches.get(a.id)!.end - story.matches.get(b.id)!.end);
  if (list.length < 2) throw new MomentUnavailable('the first stage has fewer than two played matches');
  // Half an hour after a match ends, from the middle on (then before it), when nothing is being played.
  const middle = Math.floor(list.length / 2) - 1;
  const order = [...list.slice(middle), ...list.slice(0, middle).reverse()];
  for (const m of order) {
    const at = story.matches.get(m.id)!.end + 30 * MINUTE;
    if (!liveAt(rows, story, at).length) return at;
  }
  throw new MomentUnavailable('there is no time in the first stage when no match is being played');
}

/**
 * A match day: a day of the first stage with several matches, at a time when exactly one of them
 * is being played, it has finished at least one game and the next game is under way, and other
 * matches that day are over and still to come. The later and busier days are preferred.
 */
function matchdayMoment(rows: TournamentRows, story: Story): { at: number; live: LiveChoice } {
  const zone = rows.tournament.timeZone;
  const stage = firstStage(rows);
  const dayOf = (m: MatchRow) => dayKey(story.matches.get(m.id)!.start, zone);
  const byDay = new Map<string, MatchRow[]>();
  for (const m of stage) byDay.set(dayOf(m), [...(byDay.get(dayOf(m)) ?? []), m]);
  const half = [...stage].sort((a, b) => story.matches.get(a.id)!.start - story.matches.get(b.id)!.start)[Math.floor(stage.length / 2)];
  const laterHalf = half ? story.matches.get(half.id)!.start : 0;
  type Candidate = { at: number; live: LiveChoice; score: number };
  const candidates: Candidate[] = [];
  for (const m of stage) {
    const games = (story.gamesOf.get(m.id) ?? []).filter((g) => !g.isForfeit);
    if (!real(rows, story, m) || games.length < 2) continue;
    const day = byDay.get(dayOf(m))!;
    for (let k = 1; k < games.length; k++) {
      const g = story.games.get(games[k].id)!;
      for (const share of [0.6, 0.4, 0.8, 0.25]) {
        const at = Math.round(g.start + share * (g.end - g.start));
        // Every game before this one is over (some captures have overlapping games).
        if (games.slice(0, k).some((x) => story.games.get(x.id)!.end > at)) continue;
        const live = liveAt(rows, story, at);
        if (live.length !== 1 || live[0].id !== m.id) continue;
        const before = day.filter((x) => x.id !== m.id && story.matches.get(x.id)!.end <= at).length;
        const after = day.filter((x) => x.id !== m.id && story.matches.get(x.id)!.start > at).length;
        if (!before && !after) continue;
        const score = (before && after ? 1000 : 0) + day.length * 10 + (story.matches.get(m.id)!.start >= laterHalf ? 5 : 0) + (k === 1 ? 1 : 0);
        candidates.push({ at, live: { matchId: m.id, gamesOver: k }, score });
        break;
      }
    }
  }
  if (!candidates.length) {
    throw new MomentUnavailable('no day of the first stage has a match in progress alone with other matches that day');
  }
  candidates.sort((a, b) => b.score - a.score || b.at - a.at);
  return candidates[0];
}

/** Between the two matches that decide who plays the final, half an hour before the second. */
function playoffMoment(rows: TournamentRows, story: Story): number {
  const bracketStages = new Set(rows.stages.filter((s) => s.kind === 'bracket').map((s) => s.id));
  const bracket = rows.matches
    .filter((m) => bracketStages.has(m.stageId) && m.status !== 'bye')
    .sort((a, b) => story.matches.get(a.id)!.start - story.matches.get(b.id)!.start);
  if (!bracket.length) {
    const stages = rows.stages.map((s) => `${s.name} (${s.kind})`).join(', ');
    throw new MomentUnavailable(`it has no playoff bracket in the data, only ${stages || 'no stages'}`);
  }
  const final = [...bracket].reverse().find((m) => !m.nextWinnerMatchId && m.bracketSide !== 'third_place') ?? bracket[bracket.length - 1];
  const into = bracket.filter((m) => m.nextWinnerMatchId === final.id).sort((a, b) => story.matches.get(a.id)!.start - story.matches.get(b.id)!.start);
  const second = into[into.length - 1] ?? final;
  const start = story.matches.get(second.id)!.start;
  const firstEnd = into.length ? story.matches.get(into[0].id)!.end : 0;
  return Math.max(start - 30 * MINUTE, Math.min(firstEnd + 5 * MINUTE, start - 2 * MINUTE));
}

function finishedMoment(rows: TournamentRows, story: Story): number {
  const open = rows.matches.filter((m) => m.status !== 'completed' && m.status !== 'bye' && m.status !== 'void');
  const lastEnd = Math.max(0, ...rows.matches.filter((m) => m.status === 'completed').map((m) => story.matches.get(m.id)!.end));
  if (open.length) {
    throw new MomentUnavailable(
      `it has not finished in the data: ${open.length} of ${rows.matches.length} matches have no result. ` +
      `The latest moment the data covers is --at ${new Date(lastEnd + HOUR).toISOString()}`,
    );
  }
  if (!lastEnd) throw new MomentUnavailable('no match was played');
  return lastEnd + 20 * HOUR;
}

/** The moment `name` of this tournament, or MomentUnavailable with the reason. */
export function momentOf(rows: TournamentRows, story: Story, name: MomentName): Moment {
  if (!rows.matches.some((m) => m.status !== 'bye') && name !== 'registration' && name !== 'draw') {
    throw new MomentUnavailable('it has no matches yet');
  }
  switch (name) {
    case 'registration': return { name, at: registrationMoment(rows, story) };
    case 'draw': return { name, at: drawMoment(story) };
    case 'stage': return { name, at: stageMoment(rows, story) };
    case 'matchday': { const { at, live } = matchdayMoment(rows, story); return { name, at, live }; }
    case 'playoffs': return { name, at: playoffMoment(rows, story) };
    case 'finished': return { name, at: finishedMoment(rows, story) };
  }
}

/** A moment given as a date (ISO 8601, with a zone). */
export function momentAtDate(value: string): Moment {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value)) {
    throw new Error(`--at takes ${MOMENTS.join(', ')} or a date with a zone, e.g. 2026-06-10T19:30:00+02:00`);
  }
  return { name: 'date', at: Date.parse(value) };
}

