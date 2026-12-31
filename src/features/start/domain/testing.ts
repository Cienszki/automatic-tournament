// Test helper: a tournament of four teams as Start's page gets it, at any phase, from the matches a test
// writes. Its rows are those of the schedule's, the tables' and the teams' own helpers.

import { createTranslator } from 'next-intl';
import { defaultFeatures, defaultPresentation, defaultSettings, defaultTheme } from '../../../../scripts/seed/defaults';
import { matchRow, PLAYOFFS, stageRow, testView, WARSAW } from '@/features/schedule/testing';
import type { ScheduleRows } from '@/features/schedule';
import { buildTablesView, tablesData, type StageSettings, type TablesView } from '@/features/tables';
import { teamsSeason, type Season } from '@/features/teams';
import type { TournamentShellRow } from '@/features/tournaments';
import { featuresSchema, presentationSchema, settingsSchema, themeSchema } from '@/platform/db/schema/json';
import messages from '../../../../messages/pl.json';
import { aTeamRow, five } from '@/features/teams/testing';
import type { LineWords } from './lines';
import { buildStart, type StartPage } from './page';

const TEAMS = ['a', 'b', 'c', 'd'];
export const WORDS = {
  t: createTranslator({ locale: 'pl', messages, namespace: 'schedule' }), r: createTranslator({ locale: 'pl', messages, namespace: 'rounds' }), walkover: 'walkower', fit: (name: string) => name.length,
} as unknown as LineWords;

export interface World {
  matches?: ScheduleRows['matches'];
  proposals?: ScheduleRows['proposals'];
  casters?: ScheduleRows['casters'];
  status?: TournamentShellRow['status'];
  registration?: { opensAt?: string; closesAt?: string; maxTeams?: number };
  places?: Season['places'];
  model?: Season['model'];
  shell?: Partial<TournamentShellRow>;
  features?: Partial<Record<'pickem' | 'fantasy' | 'cards', boolean>>;
}

export function aShell({ status = 'active', registration, features = {}, shell }: World = {}): TournamentShellRow {
  const settings = settingsSchema.parse(defaultSettings({ registrationOpen: status === 'registration' }));
  const base = featuresSchema.parse(defaultFeatures());
  const on = (key: 'pickem' | 'fantasy' | 'cards') => ({ [key]: { ...base[key], enabled: features[key] ?? false } });
  return {
    id: 't', organizationId: 'o', slug: 'liga', name: 'Liga', shortName: null, description: null, formatPreset: 'mmr-limited', status, visibility: 'active', ...WARSAW,
    leagueId: null, startsAt: null, endsAt: null, redirectToSlug: null, theme: themeSchema.parse(defaultTheme()), presentation: presentationSchema.parse(defaultPresentation('Liga')),
    settings: { ...settings, registration: { ...settings.registration, ...registration } }, features: { ...base, ...on('pickem'), ...on('fantasy'), ...on('cards') } as TournamentShellRow['features'],
    createdAt: '', updatedAt: '', stages: [], ...shell,
  };
}

export function world(w: World = {}): { shell: TournamentShellRow; season: Season; view: TablesView } {
  const { matches = [], proposals = [], casters = [], places = {}, model = null } = w;
  const shell = aShell(w);
  const group = { id: 'g', name: 'Grupa', tier: null, color: null, position: 1, medalUrl: null };
  const teams = TEAMS.map((id) => ({ id, name: `Team ${id.toUpperCase()}`, tag: null, logoUrl: null, slug: `team-${id}`, status: 'verified' as const }));
  const schedule = testView('mmr-limited', [...matches], { groups: [group], teams, proposals, casters, stages: [stageRow(), PLAYOFFS] });
  const data = tablesData({
    stages: [{ id: 'main', kind: 'round_robin', position: 1, ranking: null, qualifier: null }, { id: 'playoffs', kind: 'bracket', position: 2, ranking: null, qualifier: null }],
    groups: [{ id: 'g', stageId: 'main', name: 'Grupa', position: 1, highlights: [] }], groupTeams: TEAMS.map((teamId) => ({ groupId: 'g', teamId, seed: null })), members: [], seeds: [],
  }, { matches, teams });
  const stages: StageSettings[] = [{ kind: 'round_robin', settings: {} }, { kind: 'bracket', settings: { type: 'single', teams: 4, visible: true } }];
  const season = teamsSeason({
    rows: {
      teams: TEAMS.map((id, i) => aTeamRow({ id, name: `Team ${id.toUpperCase()}`, registeredAt: `2026-05-0${i + 1}T10:00:00.000Z` })), members: TEAMS.flatMap((id) => five(id)),
      stages: [{ id: 'main', position: 1, kind: 'round_robin', status: 'active' }], groups: [], groupTeams: [],
    }, schedule, places, model, status: shell.status, coaches: false,
  });
  return { shell, season, view: buildTablesView(schedule, data, stages) };
}

export const aStart = (w: World = {}): StartPage => buildStart({ ...world(w), picks: { total: 0, byTeam: {} }, prizes: { lines: [], page: false } }, WORDS);

export const inGroup = (id: string, a: string, b: string, over: Partial<ScheduleRows['matches'][number]> = {}) => matchRow({ id, groupId: 'g', teamAId: a, teamBId: b, bestOf: 2, ...over });

/** Two semifinals, the final and the match for third place. */
export function playoffs(over: Record<'s1' | 's2' | 'f' | 't', Partial<ScheduleRows['matches'][number]>>): ScheduleRows['matches'] {
  const m = (id: 's1' | 's2' | 'f' | 't', side: string, round: number, position: number) =>
    matchRow({ id, stageId: 'playoffs', bracketSide: side, round, bracketPosition: position, teamAId: null, teamBId: null, ...(round === 1 ? { nextWinnerMatchId: 'f', nextWinnerSlot: position === 1 ? 'a' as const : 'b' as const, nextLoserMatchId: 't', nextLoserSlot: position === 1 ? 'a' as const : 'b' as const } : {}), ...over[id] });
  return [m('s1', 'upper', 1, 1), m('s2', 'upper', 1, 2), m('f', 'final', 2, 1), m('t', 'third_place', 2, 1)];
}
