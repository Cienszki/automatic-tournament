// Test helper: a small tournament as the queries read it, and its season's model, so that a test of
// Drużyny says only what it is about. Three teams of five; every match is written by hand.

import { createTranslator } from 'next-intl';
import { buildView, type ScheduleRows, type ScheduleView, type Words } from '@/features/schedule';
import { deriveModel, type Model, type StatsDataset } from '@/features/stats';
import messages from '../../../../messages/pl.json';
import type { MemberRow, SeasonInput, TeamRow, TeamsRows } from './season';
import { ROLES, teamsSeason, type Season } from './season';

export type MatchRow = ScheduleRows['matches'][number];
type StageRow = ScheduleRows['stages'][number];
type Format = ScheduleView['season']['format'];

export const WORDS = {
  t: createTranslator({ locale: 'pl', messages, namespace: 'schedule' }), r: createTranslator({ locale: 'pl', messages, namespace: 'rounds' }),
} as unknown as Words;

export const aTeamRow = (o: Partial<TeamRow> & { id: string }): TeamRow => ({
  name: `Drużyna ${o.id.toUpperCase()}`, tag: null, motto: null, logoUrl: null, crest: null, status: 'verified', captainDiscord: null,
  registeredAt: '2026-01-01T00:00:00.000Z', ...o,
});

/** A player's id is also their account's last digits. */
export const accountOf = (id: string) => `7656119800000${String([...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 10_000, 7)).padStart(4, '0')}`;

export const aMemberRow = (o: Partial<MemberRow> & { id: string; teamId: string }): MemberRow => ({
  steamId64: accountOf(o.id), kind: 'player', position: null, nickname: o.id, mmr: null, profileUrl: null, smurfAccounts: [], joinedAt: '2026-01-01T00:00:00.000Z',
  leftAt: null, avatarUrl: null, pubs: null, ...o,
});

/** The five of a team: `a1` (carry) to `a5` (hard support). */
export const five = (teamId: string, o: Partial<MemberRow> = {}): MemberRow[] => ROLES.map((position, i) => aMemberRow({ id: `${teamId}${i + 1}`, teamId, position, ...o }));

/** A match as the schedule reads it: a against b, without a time. */
export const aMatchRow = (o: Partial<MatchRow> & { id: string }): MatchRow => ({
  slug: null, stageId: 'main', groupId: null, round: 1, matchday: null, kind: 'regular', replacesMatchId: null, teamAId: 'a', teamBId: 'b', bestOf: 2,
  status: 'scheduled', scheduleState: 'confirmed', scheduledAt: null, deadlineAt: null, completedAt: null, firstGameAt: null, scoreA: null, scoreB: null, winnerTeamId: null,
  forfeitTeamId: null, bracketSide: null, bracketPosition: null, code: null, nextWinnerMatchId: null, nextWinnerSlot: null, nextLoserMatchId: null, nextLoserSlot: null, ...o,
});

export const PLAYOFFS: StageRow = { id: 'playoffs', kind: 'bracket', name: 'Playoffy', position: 2, bestOf: 3, plannedRounds: null, roundNames: {} };

/** The schedule of these matches, in Warsaw, as Terminarz has it. */
const aSchedule = (matches: MatchRow[], format: Format, playoffs: StageRow): ScheduleView => buildView({
  matches, teams: [], groups: [], casters: [], proposals: [], standins: [],
  stages: [{ ...PLAYOFFS, id: 'main', kind: format === 'swiss' ? 'swiss' : 'round_robin', name: 'Liga', position: 1 }, playoffs],
}, { format, captainsSchedule: false, locale: 'pl', timeZone: 'Europe/Warsaw', base: '/liga', name: 'Liga', theme: {} as ScheduleView['theme'], streamUrl: null });

export const someRows = (o: Partial<TeamsRows> = {}): TeamsRows => ({
  teams: ['a', 'b', 'c'].map((id) => aTeamRow({ id })), members: ['a', 'b', 'c'].flatMap((id) => five(id)),
  stages: [{ id: 'main', position: 1, kind: 'round_robin', status: 'active' }], groups: [], groupTeams: [], ...o,
});

/** A counted game: the radiant's five and the dire's, with the kills of each player (the rest is even). */
export interface PlayedGame { id: string; match: string; radiant: string; dire: string; radiantWin: boolean; start?: number; duration?: number; pb?: StatsDataset['games'][number]['pb'] }

export function aModel(games: PlayedGame[]): Model {
  const teams = ['a', 'b', 'c'];
  const people = teams.flatMap((id) => ROLES.map((_, i) => ({ team: id, id: `${id}${i + 1}`, role: ['Carry', 'Mid', 'Offlane', 'Soft Support', 'Hard Support'][i] })));
  const numbers = (hero: number, won: boolean) => {
    const row = Array<number>(33).fill(0);
    [hero, won ? 8 : 3, won ? 2 : 7, won ? 12 : 5, won ? 520 : 380, won ? 560 : 420, 150, 8, 14_000].forEach((n, i) => { row[i] = n; });
    return row;
  };
  return deriveModel({
    tournamentId: 't', generatedAt: '2026-01-01T00:00:00.000Z',
    teams: teams.map((id) => ({ id, name: `Drużyna ${id.toUpperCase()}` })),
    players: people.map((p) => ({ id: accountOf(p.id), name: p.id, teamId: p.team, role: p.role })),
    matches: [...new Map(games.map((g) => [g.match, g])).values()].map((g) => ({ id: g.match, teamA: g.radiant, teamB: g.dire, scoreA: 0, scoreB: 0, winnerId: null, completedAt: 0 })),
    games: games.map((g) => ({ id: g.id, matchId: g.match, radiant: g.radiant, dire: g.dire, radiantWin: g.radiantWin, duration: g.duration ?? 2400, start: g.start ?? 1_780_000_000, firstBlood: 60, pb: g.pb ?? [] })),
    perfs: games.flatMap((g, i) => people.filter((p) => p.team === g.radiant || p.team === g.dire)
      .map((p): StatsDataset['perfs'][number] => [i, accountOf(p.id), p.team, ...numbers(10 + people.indexOf(p), (p.team === g.radiant) === g.radiantWin)])),
  });
}

/** `format` and `playoffs` are the schedule's; the stages of `rows` say only how far each has come. */
export const aSeason = ({ matches = [], format = 'league', playoffs = PLAYOFFS, ...o }: Partial<SeasonInput> & { matches?: MatchRow[]; format?: Format; playoffs?: StageRow } = {}): Season =>
  teamsSeason({ rows: someRows(), schedule: aSchedule(matches, format, playoffs), model: null, status: 'active', coaches: false, ...o });
