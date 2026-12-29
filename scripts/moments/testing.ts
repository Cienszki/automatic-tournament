// A small made-up tournament for the moment tests, as database rows: four teams in two groups of
// two, a match each day, a second round a week later, then a final (the prototype's test
// tournament, season/testing.ts). Every match is a bo3 won 2:0 in two half-hour games an hour apart.

import { defaultFeatures, defaultPresentation, defaultSettings, defaultTheme } from '../seed/defaults';
import { emptyRows, type MatchRow, type Rows, type TournamentRows } from './rows';
import { HOUR, MINUTE } from './story';

/** 1 March 2026, 18:00 in Warsaw. */
export const START = Date.UTC(2026, 2, 1, 17);
export const day = (n: number, hours = 0): number => START + n * 24 * HOUR + hours * HOUR;
const d = (ms: number) => new Date(ms);
const T = 't';
const CREATED = d(day(-30));

export function aMatchRow(o: Partial<MatchRow> & { id: string }): MatchRow {
  return {
    tournamentId: T, slug: null, stageId: 'groups', groupId: 'A', round: 1, matchday: null, kind: 'regular', kindNote: null, replacesMatchId: null, tieRef: null,
    teamAId: null, teamBId: null, bestOf: 3, status: 'completed', scheduleState: 'confirmed', schedulingMethod: null, scheduledAt: d(day(0)),
    deadlineAt: null, rescheduleLatestAt: null, rescheduleMaxHoursLater: null, scoreA: 2, scoreB: 0, winnerTeamId: null, completedAt: null,
    forfeitTeamId: null, forfeitScope: null, forfeitReason: null, bracketSide: null, bracketPosition: null, code: null, nextWinnerMatchId: null,
    nextWinnerSlot: null, nextLoserMatchId: null, nextLoserSlot: null, draftPenalties: [], createdAt: CREATED, updatedAt: CREATED, ...o,
  };
}

const team = (id: string, name: string, registeredAt: number): Rows<'teams'> => ({
  tournamentId: T, id, name, tag: null, logoUrl: null, crest: null, motto: null, status: 'verified', captainUserId: null, captainDiscord: null, seedMmr: null,
  mmrCapAtRegistration: null, bannedAt: null, bannedBy: null, banReason: null, registeredAt: d(registeredAt), updatedAt: CREATED,
});

function games(m: MatchRow): Rows<'games'>[] {
  return [0, 1].map((n) => ({
    tournamentId: T, id: `${m.id}-${n + 1}`, matchId: m.id, number: n + 1, dotaMatchId: 7_000_000 + n + m.id.length * 10 + m.id.charCodeAt(1),
    radiantTeamId: m.teamAId, direTeamId: m.teamBId, radiantWin: true, isForfeit: false, forfeitTeamId: null,
    startedAt: d(m.scheduledAt!.getTime() + n * HOUR), durationSeconds: 1800, firstBloodSeconds: 60, picksBans: [], parsed: true,
    source: 'league-sync', importedBy: null, importedAt: d(m.scheduledAt!.getTime() + 3 * HOUR),
  }));
}

export function aTournamentRows(): TournamentRows {
  const rows = emptyRows({
    id: T, organizationId: 'org', seriesId: null, slug: 'testowy', name: 'Test', shortName: null, description: null, formatPreset: 'mmr-limited',
    status: 'completed', visibility: 'active', serving: 'live', locale: 'pl', timeZone: 'Europe/Warsaw', leagueId: null, startsAt: d(day(0)), endsAt: d(day(21)),
    redirectToTournamentId: null, previewToken: null, fantasyPreset: null, theme: defaultTheme() as never, presentation: defaultPresentation('Test') as never,
    settings: { ...defaultSettings({ registrationOpen: false }), registration: { enabled: false, requireApproval: false, opensAt: d(day(-20)).toISOString(), closesAt: d(day(-10)).toISOString() } } as never,
    features: defaultFeatures() as never, botSettings: null, createdBy: null, createdAt: CREATED, updatedAt: CREATED,
  });
  const stage = (id: string, position: number, kind: 'round_robin' | 'bracket') => ({
    tournamentId: T, id, position, kind, name: id === 'groups' ? 'Grupy' : 'Playoffy', status: 'complete' as const, defaultBestOf: 3,
    settings: { legs: 1 } as never, state: { tieDecisions: [] }, ranking: null, advancement: [], createdAt: CREATED, updatedAt: CREATED,
  });
  rows.stages = [stage('groups', 1, 'round_robin'), stage('cup', 2, 'bracket')];
  rows.groups = ['A', 'B'].map((id, i) => ({ tournamentId: T, id, stageId: 'groups', name: `Grupa ${id}`, position: i + 1, tier: null, color: null, settings: {}, createdAt: CREATED }));
  rows.teams = [team('red', 'Czerwoni', day(-19)), team('blue', 'Niebiescy', day(-17)), team('green', 'Zieloni', day(-15)), team('gold', 'Żółci', day(-12))];
  rows.groupTeams = [['A', 'red'], ['A', 'blue'], ['B', 'green'], ['B', 'gold']].map(([groupId, teamId]) => ({ tournamentId: T, groupId, teamId, seed: null }));
  rows.teamMembers = rows.teams.map((x) => ({
    tournamentId: T, id: `${x.id}-1`, teamId: x.id, steamId64: `7656119800000000${rows.teams.indexOf(x)}`, kind: 'player', position: 'carry',
    nickname: `${x.name} carry`, mmr: 4000, mmrProofUrl: null, profileUrl: null, smurfAccounts: [], joinedAt: x.registeredAt, leftAt: null, leftReason: null, updatedAt: CREATED,
  }));
  rows.matches = [
    aMatchRow({ id: 'm1', teamAId: 'red', teamBId: 'blue', winnerTeamId: 'red', scheduledAt: d(day(0)) }),
    aMatchRow({ id: 'm2', groupId: 'B', teamAId: 'green', teamBId: 'gold', winnerTeamId: 'green', scheduledAt: d(day(0, 3)) }),
    aMatchRow({ id: 'm3', round: 2, teamAId: 'blue', teamBId: 'red', winnerTeamId: 'blue', scheduledAt: d(day(8)) }),
    aMatchRow({ id: 'm4', round: 2, groupId: 'B', teamAId: 'gold', teamBId: 'green', winnerTeamId: 'gold', scheduledAt: d(day(8, 1.5)) }),
    aMatchRow({ id: 'show', round: 2, groupId: null, kind: 'showmatch', teamAId: 'red', teamBId: 'gold', winnerTeamId: 'red', scheduledAt: d(day(8, 4)) }),
    aMatchRow({
      id: 'final', stageId: 'cup', groupId: null, teamAId: 'red', teamBId: 'green', winnerTeamId: 'red', scheduledAt: d(day(20)),
      bracketSide: 'final', bracketPosition: 1, code: 'GF',
    }),
  ];
  for (const m of rows.matches) m.completedAt = d(m.scheduledAt!.getTime() + 90 * MINUTE);
  rows.games = rows.matches.flatMap(games);
  rows.performances = rows.games.flatMap((g) => [g.radiantTeamId!, g.direTeamId!].map((teamId) => ({
    tournamentId: T, gameId: g.id, steamId64: rows.teamMembers.find((m) => m.teamId === teamId)!.steamId64!, teamId, heroId: 1,
    kills: 10, deaths: 1, assists: 0, extra: {},
  }) as unknown as Rows<'performances'>));
  return rows;
}

/** The rows as plain JSON, to compare a source before and after. */
export const snapshot = (rows: TournamentRows): string => JSON.stringify(rows);
