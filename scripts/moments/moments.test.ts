// @vitest-environment node
// The cut, the moments and the shift, on a small made-up tournament (testing.ts). Level 1: rows in,
// rows out, no database.

import { describe, expect, it } from 'vitest';
import { cutAt, liveMatches } from './cut';
import { copySlug, isCopy, planCopy, retarget, TOOL_USER_ID } from './copy';
import { momentAtDate, momentOf, MomentUnavailable, MOMENTS } from './moments';
import { shiftFor, shiftJson, shiftRows } from './shift';
import { buildStory, HOUR, MINUTE, registrationWindow } from './story';
import { aMatchRow, aTournamentRows, day, snapshot } from './testing';
import type { Rows } from './rows';

const rows = aTournamentRows();
const story = buildStory(rows);
const at = (n: number, hours = 0) => cutAt({ rows, story, at: day(n, hours) });
const match = (cut: ReturnType<typeof at>, id: string) => cut.matches.find((m) => m.id === id);

describe('the cut', () => {
  it('hides what has not happened', () => {
    const cut = at(2);
    expect(cut.matches.filter((m) => m.status === 'completed').map((m) => m.id)).toEqual(['m1', 'm2']);
    expect(match(cut, 'm3')).toMatchObject({ status: 'scheduled', scoreA: null, scoreB: null, winnerTeamId: null, completedAt: null });
    expect(cut.games.map((g) => g.matchId)).toEqual(['m1', 'm1', 'm2', 'm2']);
    expect(new Set(cut.performances.map((p) => p.gameId))).toEqual(new Set(['m1-1', 'm1-2', 'm2-1', 'm2-2']));
    expect(cut.tournament.status).toBe('active');
  });

  it('shows the match being played as live, with the games it has finished', () => {
    // m1: game 1 from 18:00 to 18:30, game 2 from 19:00 to 19:30.
    const cut = at(0, 1.25);
    expect(liveMatches(cut).map((m) => [m.id, m.scoreA, m.scoreB, m.winnerTeamId])).toEqual([['m1', 1, 0, null]]);
    expect(cut.games.map((g) => g.id)).toEqual(['m1-1']);
    expect(liveMatches(at(0, 0.25))[0]).toMatchObject({ id: 'm1', scoreA: 0, scoreB: 0 });
  });

  it('names the winner of a prize given by hand only once everything is played', () => {
    const prize: Rows<'prizes'> = {
      tournamentId: rows.tournament.id, id: 'viewer', category: 'Dla widza', description: '', details: 'Puzzle', rule: { kind: 'hand', how: 'Losowanie' }, quantity: null,
      amount: null, currency: null, imageUrl: null, winnerTeamId: null, winnerSteamId64: null, winnerName: 'widz', position: 1, visible: true,
      createdAt: rows.tournament.createdAt, updatedAt: rows.tournament.createdAt,
    };
    const source = { ...rows, prizes: [prize] };
    expect([5, 21].map((n) => cutAt({ rows: source, story, at: day(n) }).prizes[0].winnerName)).toEqual([null, 'widz']);
  });

  it('names a bracket team only when the stage before it is over', () => {
    expect(match(at(5), 'final')).toMatchObject({ teamAId: null, teamBId: null, status: 'scheduled' });
    expect(match(at(10), 'final')).toMatchObject({ teamAId: 'red', teamBId: 'green' });
    expect(at(21).tournament.status).toBe('completed');
    expect(at(10).stages.map((s) => s.status)).toEqual(['complete', 'planned']);
    expect(at(2).stages.map((s) => s.status)).toEqual(['active', 'planned']);
  });

  it('lists teams as they sign up, and has no draw and no matches before the draw', () => {
    const cut = at(-16);
    expect(cut.teams.map((x) => x.id)).toEqual(['red', 'blue']);
    expect(cut.teamMembers.map((m) => m.teamId)).toEqual(['red', 'blue']);
    expect([cut.groupTeams, cut.matches, cut.games, cut.performances]).toEqual([[], [], [], []]);
    expect(cut.groups).toHaveLength(2);
    expect(cut.tournament.status).toBe('registration');
    expect(cut.tournament.settings.registration.enabled).toBe(true);
    const closed = at(-9.5);
    expect(closed.teams).toHaveLength(4);
    expect([closed.groupTeams.length, closed.matches.length, closed.tournament.settings.registration.enabled]).toEqual([0, 0, false]);
    expect(at(-8.5).groupTeams).toHaveLength(4);
  });

  it('knows a Swiss round only once the round before it is over', () => {
    const swiss = aTournamentRows();
    swiss.stages[0] = { ...swiss.stages[0], kind: 'swiss' };
    const s = buildStory(swiss);
    const ids = (n: number, h = 0) => cutAt({ rows: swiss, story: s, at: day(n, h) }).matches.filter((m) => m.stageId === 'groups').map((m) => m.id);
    expect(ids(0, 1)).toEqual(['m1', 'm2']);
    expect(ids(1)).toEqual(['m1', 'm2', 'm3', 'm4', 'show']);
  });

  it('turns later answers back into waiting requests and drops later penalties', () => {
    const source = aTournamentRows();
    const created = new Date(day(5));
    source.matches[2].draftPenalties = [
      { id: 'p1', teamId: 'blue', games: [1], level: 1, issuedAt: new Date(day(6)).toISOString(), issuedBy: 'admin' },
      { id: 'p2', teamId: 'blue', games: [2], level: 2, issuedAt: new Date(day(9)).toISOString(), issuedBy: 'admin' },
    ];
    source.rescheduleRequests = [{
      tournamentId: 't', id: 'r1', matchId: 'm3', teamId: 'blue', requestedBy: null, originalAt: new Date(day(7)), proposedAt: new Date(day(8)),
      status: 'approved', respondedBy: null, respondedAt: new Date(day(7, -2)), createdAt: created,
    }];
    source.standinRequests = [{
      tournamentId: 't', id: 's1', matchId: 'm3', teamId: 'blue', requestedBy: null, replacedMemberId: 'blue-1', replacedMmr: null, standinSteamId64: null,
      standinProfileUrl: null, standinNickname: 'Zastępca', standinMmr: 3000, standinRegistrationUserId: null, gameNumbers: [2], status: 'approved',
      respondedBy: null, respondedAt: new Date(day(6)), rejectionReason: null, appealedAt: null, appealResolvedBy: null, appealResolvedAt: null,
      appealNote: null, createdAt: created, updatedAt: created,
    }] as Rows<'standinRequests'>[];
    const s = buildStory(source);
    const cut = cutAt({ rows: source, story: s, at: day(5, 12) });
    expect(cut.rescheduleRequests).toMatchObject([{ id: 'r1', status: 'pending', respondedAt: null }]);
    expect(cut.matches.find((m) => m.id === 'm3')).toMatchObject({ scheduleState: 'proposed', scheduledAt: new Date(day(7)), draftPenalties: [] });
    expect(cut.standinRequests).toMatchObject([{ id: 's1', status: 'pending', respondedAt: null, gameNumbers: [2] }]);
    const later = cutAt({ rows: source, story: s, at: day(7) });
    expect(later.standinRequests[0].status).toBe('approved');
    expect(later.matches.find((m) => m.id === 'm3')!.draftPenalties.map((p) => p.id)).toEqual(['p1']);
    expect(later.rescheduleRequests[0].status).toBe('approved');
  });

  it('keeps a walkover recorded later out of a match played before it', () => {
    // Blue won m3 on day 8 in two real games; on day 12 a disqualification gave it to red by walkover.
    const source = aTournamentRows();
    source.games = source.games.map((g) => (g.matchId === 'm3' ? { ...g, number: g.number + 2 } : g));
    const forfeit = (n: number) => ({
      ...source.games.find((g) => g.matchId === 'm3')!, id: `m3-forfeit-${n}`, number: n, dotaMatchId: null, isForfeit: true, forfeitTeamId: 'blue',
      radiantTeamId: 'blue', direTeamId: 'red', radiantWin: false, startedAt: new Date(day(12)), durationSeconds: null,
    });
    source.games.push(forfeit(1), forfeit(2));
    Object.assign(source.matches[2], {
      scoreA: 0, scoreB: 2, winnerTeamId: 'red', forfeitTeamId: 'blue', forfeitScope: 'series', forfeitReason: 'Dyskwalifikacja', completedAt: new Date(day(12)),
    });
    const s = buildStory(source);
    const before = cutAt({ rows: source, story: s, at: day(10) });
    expect(before.matches.find((m) => m.id === 'm3')).toMatchObject({
      status: 'completed', scoreA: 2, scoreB: 0, winnerTeamId: 'blue', forfeitTeamId: null, forfeitScope: null, forfeitReason: null,
      completedAt: new Date(day(8, 1.5)),
    });
    expect(before.games.filter((g) => g.matchId === 'm3').map((g) => g.id)).toEqual(['m3-1', 'm3-2']);
    const after = cutAt({ rows: source, story: s, at: day(13) });
    expect(after.matches.find((m) => m.id === 'm3')).toMatchObject({ scoreA: 0, scoreB: 2, winnerTeamId: 'red', forfeitTeamId: 'blue' });
    expect(after.games.filter((g) => g.matchId === 'm3')).toHaveLength(4);
  });

  it('moves no date for a walkover: only a real game says when a match was played', () => {
    const source = aTournamentRows();
    // m2 was never played: both games are walkovers recorded the next afternoon.
    source.games = source.games.map((g) => (g.matchId === 'm2'
      ? { ...g, isForfeit: true, dotaMatchId: null, forfeitTeamId: 'gold', startedAt: new Date(day(1, -4.25)), durationSeconds: null } : g));
    source.performances = source.performances.filter((p) => !p.gameId.startsWith('m2-'));
    const cut = cutAt({ rows: source, story: buildStory(source), at: day(2) });
    expect(cut.matches.find((m) => m.id === 'm2')!.scheduledAt).toEqual(source.matches[1].scheduledAt);
  });

  it('shows a ban only from the day it was given', () => {
    const source = aTournamentRows();
    Object.assign(source.teams[3], { status: 'banned', bannedAt: new Date(day(9)), bannedBy: 'admin', banReason: 'Smurf' });
    const s = buildStory(source);
    expect(cutAt({ rows: source, story: s, at: day(5) }).teams[3]).toMatchObject({ status: 'verified', bannedAt: null, bannedBy: null, banReason: null });
    expect(cutAt({ rows: source, story: s, at: day(10) }).teams[3]).toMatchObject({ status: 'banned', banReason: 'Smurf' });
  });

  it('assigns a coach to a match only from the time it was done', () => {
    const source = aTournamentRows();
    source.matchCoaches = [{
      tournamentId: 't', matchId: 'm3', teamId: 'blue', steamId64: null, profileUrl: null, nickname: 'Trener', assignedBy: null, assignedAt: new Date(day(7)),
    }];
    const s = buildStory(source);
    expect(cutAt({ rows: source, story: s, at: day(5) }).matchCoaches).toEqual([]);
    expect(cutAt({ rows: source, story: s, at: day(7.5) }).matchCoaches).toHaveLength(1);
  });

  it('keeps a match that is live in the data live, with the games it has so far', () => {
    const source = aTournamentRows();
    source.matches[2] = { ...source.matches[2], status: 'live', scoreA: 1, scoreB: 0, winnerTeamId: null, completedAt: null };
    source.games = source.games.filter((g) => g.id !== 'm3-2');
    const s = buildStory(source);
    expect(match(cutAt({ rows: source, story: s, at: day(8, 1) }), 'm3')).toMatchObject({ status: 'live', scoreA: 1, scoreB: 0 });
    expect(match(cutAt({ rows: source, story: s, at: day(7) }), 'm3')).toMatchObject({ status: 'scheduled', scoreA: null });
  });

  it('keeps a rematch out until the match it replaces is over', () => {
    const source = aTournamentRows();
    source.matches.push(aMatchRow({ id: 'again', kind: 'rematch', replacesMatchId: 'm3', round: 2, teamAId: 'blue', teamBId: 'red', winnerTeamId: 'red', scheduledAt: new Date(day(12)) }));
    const s = buildStory(source);
    expect(cutAt({ rows: source, story: s, at: day(8) }).matches.some((m) => m.id === 'again')).toBe(false);
    expect(cutAt({ rows: source, story: s, at: day(9) }).matches.find((m) => m.id === 'again')?.status).toBe('scheduled');
  });

  it('never changes the rows it is given, and gives the same answer every time', () => {
    const source = aTournamentRows();
    const before = snapshot(source);
    const a = cutAt({ rows: source, story: buildStory(source), at: day(8, 3) });
    const b = cutAt({ rows: source, story: buildStory(source), at: day(8, 3) });
    expect(snapshot(source)).toBe(before);
    expect(snapshot(a)).toBe(snapshot(b));
  });
});

describe('the moments of a tournament', () => {
  it('follow one another and mean what they say', () => {
    const m = (name: (typeof MOMENTS)[number]) => momentOf(rows, story, name).at;
    expect(m('registration')).toBeLessThan(m('draw'));
    expect(m('draw')).toBeLessThan(m('stage'));
    expect(m('stage')).toBeLessThan(m('matchday'));
    expect(m('matchday')).toBeLessThan(m('playoffs'));
    expect(m('playoffs')).toBeLessThan(m('finished'));
    const reg = cutAt({ rows, story, at: m('registration') });
    expect(reg.teams.length).toBeGreaterThanOrEqual(2);
    expect(reg.teams.length).toBeLessThan(rows.teams.length);
    expect(cutAt({ rows, story, at: m('draw') })).toMatchObject({ matches: [], groupTeams: [] });
    expect(cutAt({ rows, story, at: m('stage') }).matches.some((x) => x.status === 'live')).toBe(false);
    expect(cutAt({ rows, story, at: m('finished') }).tournament.status).toBe('completed');
  });

  it('picks a match day with exactly one match live, a game won and the next under way, and matches before and after', () => {
    const moment = momentOf(rows, story, 'matchday');
    const cut = cutAt({ rows, story, at: moment.at });
    const live = liveMatches(cut);
    expect(live.map((x) => x.id)).toEqual(['m4']);
    expect((live[0].scoreA ?? 0) + (live[0].scoreB ?? 0)).toBeGreaterThanOrEqual(1);
    const next = story.games.get('m4-2')!;
    expect(moment.at).toBeGreaterThanOrEqual(next.start);
    expect(moment.at).toBeLessThan(next.end);
    expect(match(cut, 'm3')!.status).toBe('completed');
    expect(match(cut, 'show')!.status).toBe('scheduled');
  });

  it('prefers matches before and after the live one, and falls back to one side only when no moment has both', () => {
    expect(momentOf(rows, story, 'matchday').live).toMatchObject({ matchId: 'm4', gamesOver: 1, before: 1, after: 1 });
    const fewer = aTournamentRows();
    fewer.matches = fewer.matches.filter((m) => m.id !== 'show');
    fewer.games = fewer.games.filter((g) => g.matchId !== 'show');
    const moment = momentOf(fewer, buildStory(fewer), 'matchday');
    expect(moment.live!.before + moment.live!.after).toBe(1);
    expect(liveMatches(cutAt({ rows: fewer, story: buildStory(fewer), at: moment.at }))).toHaveLength(1);
  });

  it('refuses a moment the data does not have, and says why', () => {
    const league = aTournamentRows();
    league.stages = league.stages.slice(0, 1);
    league.matches = league.matches.filter((m) => m.stageId === 'groups');
    expect(() => momentOf(league, buildStory(league), 'playoffs')).toThrow(MomentUnavailable);
    expect(() => momentOf(league, buildStory(league), 'playoffs')).toThrow(/no playoff bracket.*Grupy \(round_robin\)/);
    const open = aTournamentRows();
    open.matches[4] = { ...open.matches[4], status: 'scheduled', scoreA: null, scoreB: null, winnerTeamId: null };
    open.games = open.games.filter((g) => g.matchId !== 'final');
    expect(() => momentOf(open, buildStory(open), 'finished')).toThrow(/has not finished in the data: 1 of 6 matches have no result\. The latest moment the data covers is --at /);
  });

  it('takes a date with a zone, and nothing else', () => {
    expect(momentAtDate('2026-03-09T19:30:00+01:00').at).toBe(Date.UTC(2026, 2, 9, 18, 30));
    expect(() => momentAtDate('2026-03-09 19:30')).toThrow(/a date with a zone/);
  });

  it('closes sign-ups when the teams did, where the stored date was not kept', () => {
    const late = aTournamentRows();
    late.teams = late.teams.map((x, i) => ({ ...x, registeredAt: new Date(day(-9 + i * 0.5)) }));
    const window = registrationWindow(late, day(0));
    expect(window.closes).toBe(Math.min(day(-7.5) + HOUR, day(-2)));
    expect(registrationWindow(rows, day(0)).closes).toBe(day(-10));
  });
});

describe('moving a cut in time', () => {
  it('moves every time, and the ISO times inside JSON, but no text', () => {
    const cut = at(8, 3);
    const moved = shiftRows({ ...cut, teams: cut.teams.map((x) => ({ ...x, name: '2026-03-01T17:00:00.000Z' })) }, HOUR);
    expect(moved.matches[0].scheduledAt!.getTime()).toBe(cut.matches[0].scheduledAt!.getTime() + HOUR);
    expect(moved.tournament.settings.registration.closesAt).toBe(new Date(Date.parse(cut.tournament.settings.registration.closesAt!) + HOUR).toISOString());
    expect(moved.teams[0].name).toBe('2026-03-01T17:00:00.000Z');
    expect(shiftJson({ a: ['2026-01-01T00:00:00Z', 'x', 3] }, MINUTE)).toEqual({ a: ['2026-01-01T00:01:00.000Z', 'x', 3] });
  });

  it('rounds to a quarter of an hour unless that would step over something that happens', () => {
    const now = Date.UTC(2026, 11, 21, 18, 7);
    const quiet = day(5);
    expect(shiftFor(story, quiet, now) % (15 * MINUTE)).toBe(0);
    // A game ends at 19:30; a moment one minute before it must not move past it.
    const tight = day(0, 1.5) - MINUTE;
    const delta = shiftFor(story, tight, now);
    expect(now - delta).toBeLessThan(day(0, 1.5));
  });
});

describe('a planned copy', () => {
  const now = Date.UTC(2026, 11, 21, 18, 0);
  it('carries no live hooks: no league id, no lobby bot, no automatic result sync', () => {
    const source = aTournamentRows();
    source.tournament = {
      ...source.tournament, leagueId: 17_999,
      botSettings: { enabled: true, postMatch: { syncDelayMinutes: 5, autoSyncEnabled: true } } as unknown as typeof source.tournament.botSettings,
    };
    const copied = planCopy(source, 'stage', { now }).rows.tournament;
    expect(copied.leagueId).toBeNull();
    expect(copied.botSettings).toMatchObject({ enabled: false, postMatch: { autoSyncEnabled: false, syncDelayMinutes: 5 } });
    expect(planCopy(rows, 'stage', { now }).rows.tournament.botSettings).toBeNull();
  });

  it('lands its moment on now, under its own id and slug, with the marks of a copy', () => {
    const plan = planCopy(rows, 'matchday', { now });
    expect(plan.slug).toBe('testowy-matchday');
    expect(plan.id).toBe('moment-testowy-matchday');
    expect(plan.rows.tournament).toMatchObject({ id: plan.id, slug: plan.slug, createdBy: TOOL_USER_ID, previewToken: null, seriesId: null });
    expect(plan.rows.matches.every((m) => m.tournamentId === plan.id)).toBe(true);
    const live = liveMatches(plan.rows)[0];
    expect(live.scheduledAt!.getTime()).toBeLessThan(now);
    expect(plan.rows.matches.find((m) => m.id === 'show')!.scheduledAt!.getTime()).toBeGreaterThan(now);
    expect(Math.abs(plan.moment.at + plan.delta - now)).toBeLessThanOrEqual(7.5 * MINUTE);
  });

  it('is the same every time for the same moment and now, and leaves the source alone', () => {
    const before = snapshot(rows);
    expect(snapshot(planCopy(rows, 'stage', { now }).rows)).toBe(snapshot(planCopy(rows, 'stage', { now }).rows));
    expect(snapshot(rows)).toBe(before);
  });

  it('names a copy at a date by the date', () => {
    expect(copySlug('pdl', momentAtDate('2026-03-09T19:30:00Z'))).toBe('pdl-at-20260309-1930');
  });

  it('is a copy only by all three marks', () => {
    const plan = planCopy(rows, 'stage', { now });
    const registry = { [plan.id]: { slug: plan.slug, sourceId: 't', sourceSlug: 'testowy', moment: 'stage', at: '', madeAt: '' } };
    expect(isCopy(plan.rows.tournament, registry)).toBe(true);
    expect(isCopy({ ...plan.rows.tournament, createdBy: null }, registry)).toBe(false);
    expect(isCopy({ ...plan.rows.tournament, slug: 'other' }, registry)).toBe(false);
    expect(isCopy(plan.rows.tournament, {})).toBe(false);
    const named = retarget(rows, 'wiosenna', 'wiosenna');
    expect(isCopy(named.tournament, { wiosenna: { ...registry[plan.id], slug: 'wiosenna' } })).toBe(false);
  });
});
