// Rows for the schedule's tests: one match with everything it needs, and a season built from them.

import { defaultTheme } from '../../../../scripts/seed/defaults';
import { themeSchema } from '@/platform/db/schema/json';
import type { MatchRow, ScheduleFormat, ScheduleRows, StageRow } from './rows';
import { buildSeason, type Season } from './season';
import { buildView, type ScheduleView } from './view';

/** Monday 22 June 2026, 18:00 in Warsaw. */
export const MONDAY = Date.UTC(2026, 5, 22, 16);
export const day = (n: number, hours = 0): string => new Date(MONDAY + (n * 24 + hours) * 3_600_000).toISOString();

export function matchRow(over: Partial<MatchRow> & { id: string }): MatchRow {
  return {
    slug: null, stageId: 'main', groupId: null, round: 1, matchday: null, kind: 'regular', replacesMatchId: null, teamAId: 'a', teamBId: 'b', bestOf: 3,
    status: 'scheduled', scheduleState: 'confirmed', scheduledAt: day(0), deadlineAt: null, completedAt: null, firstGameAt: null, scoreA: null, scoreB: null, winnerTeamId: null,
    forfeitTeamId: null, bracketSide: null, bracketPosition: null, code: null, nextWinnerMatchId: null, nextWinnerSlot: null, nextLoserMatchId: null, nextLoserSlot: null,
    ...over,
  };
}

/** A result, over the given match. */
export const played = (scoreA = 2, scoreB = 0): Partial<MatchRow> => ({ status: 'completed', scoreA, scoreB });

export const stageRow = (over: Partial<StageRow> = {}): StageRow => ({ id: 'main', kind: 'round_robin', name: 'Liga', position: 1, bestOf: 3, plannedRounds: null, roundNames: {}, ...over });
export const PLAYOFFS = stageRow({ id: 'playoffs', kind: 'bracket', name: 'Playoffy', position: 2 });

export const WARSAW = { locale: 'pl', timeZone: 'Europe/Warsaw' };

const scheduleRows = (format: ScheduleFormat, matches: MatchRow[], rows: Partial<ScheduleRows>): ScheduleRows => ({
  teams: ['a', 'b', 'c', 'd'].map((id) => ({ id, slug: `team-${id}`, name: `Team ${id.toUpperCase()}`, tag: null, logoUrl: null, status: 'verified' as const })),
  groups: [], casters: [], proposals: [], standins: [], ...rows,
  stages: rows.stages ?? [stageRow({ kind: format === 'swiss' ? 'swiss' : 'round_robin' }), PLAYOFFS], matches,
});

export const season = (format: ScheduleFormat, matches: MatchRow[], rows: Partial<ScheduleRows> = {}): Season =>
  buildSeason(scheduleRows(format, matches, rows), { format, captainsSchedule: format === 'mmr-limited', ...WARSAW });

/** The same season with its steps, as a page gets it. */
export const testView = (format: ScheduleFormat, matches: MatchRow[], rows: Partial<ScheduleRows> = {}): ScheduleView =>
  buildView(scheduleRows(format, matches, rows), {
    format, captainsSchedule: format === 'mmr-limited', ...WARSAW, base: '/liga', name: 'Liga', theme: themeSchema.parse(defaultTheme()), streamUrl: 'https://twitch.tv/liga',
  });
