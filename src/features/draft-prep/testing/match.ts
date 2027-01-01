// Test helper: match preparation of a real fixture (PDL season 2 as it was published), with the
// public meta made up: every hero equally strong, one patch. Only tests use it.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allHeroes, deriveModel, eloNow, type Model, type StatsDataset } from '@/features/stats';
import { applyEdits, buildProfile, draftOrder, heroMeta, makeRoleFit, playerModel, teamHabits, tournamentPairs, type DraftInput } from '@/lib/draft-prep/engine';
import type { DpMeta } from '@/lib/draft-prep/types';
import { prepContext, type PrepContext, type PrepInput, type PrepTeam } from '../domain/context';
import { lineupOf } from '../domain/lineup';

export const DATASET = JSON.parse(readFileSync(join(__dirname, '../../../../fixtures/exports/pdl-s2/published/stats-dataset.json'), 'utf8')) as StatsDataset;
export const META: DpMeta = {
  patches: [{ name: '7.40', start: 1_700_000_000 }],
  heroes: allHeroes().map((id) => ({ id, cm: true, proPick: 20, proWin: 10, proBan: 5, hiPick: 1000, hiWin: 500, pubPick: 1000, pubWin: 500 })),
};

const POSITION: Record<string, string> = { Carry: 'carry', Mid: 'mid', Offlane: 'offlane', 'Soft Support': 'soft_support', 'Hard Support': 'hard_support' };
/** The fixture's teams, all to play `[first, second]` next, with the given stand-ins. */
export function fixtureContext(standins: PrepInput['standins'] = []): PrepContext {
  const teams = DATASET.teams.filter((x) => DATASET.players.filter((p) => p.teamId === x.id).length >= 5);
  return prepContext({
    dates: { locale: 'pl', timeZone: 'Europe/Warsaw' },
    teams: teams.map((x) => ({ id: x.id, slug: x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name: x.name, tag: x.tag ?? null, logo: null, color: '#123456', elo: 1500 })),
    members: DATASET.players.map((p) => ({ teamId: p.teamId ?? '', steamId64: p.id, nickname: p.name, position: POSITION[p.role ?? ''] ?? null, kind: 'player', leftAt: null, avatarUrl: null })),
    matches: [{ id: 'next', a: teams[0].id, b: teams[1].id, bestOf: 3, at: 1, deadline: null, when: 'pt., 2 sty, 20:00', done: false, ended: 0 }],
    standins,
  });
}

/** What the page gives the engine for a pair of teams. */
export function draftInput(model: Model, us: PrepTeam, them: PrepTeam, over: Partial<DraftInput> = {}): DraftInput {
  const [fit, rows, elo] = [makeRoleFit(model, null), heroMeta(META), eloNow(model)];
  const five = (team: PrepTeam) => ({
    team: team.id,
    players: lineupOf(team, []).map((s) => applyEdits(playerModel(buildProfile({ key: s.key, sid32: s.sid32, sid64: s.sid64, name: s.name, role: s.role ?? undefined }, model, undefined, META, fit), rows, fit), undefined, undefined)),
  });
  return {
    order: draftOrder(), usFirst: true, steps: Array<number | null>(24).fill(null), assign: {}, us: five(us), them: five(them),
    habitsUs: teamHabits(model, us.id), habitsThem: teamHabits(model, them.id), meta: rows, mu: new Map(), pairs: tournamentPairs(model), ht: null, fit,
    elo: [elo.get(us.id) ?? 1500, elo.get(them.id) ?? 1500], ...over,
  };
}
export const fixtureModel = (): Model => deriveModel(DATASET);
