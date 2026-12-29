import { beforeEach, describe, expect, it, vi } from 'vitest';

const stage = (kind: string, settings: object = {}) => ({ kind, settings });
const state = vi.hoisted(() => ({ stages: [] as unknown[], groups: [{ id: 'swiss', slug: 'swiss', name: 'Swiss' }, { id: 'division-1', slug: 'elite', name: 'Elite' }] }));
vi.mock('../../load-shell', () => ({ loadShell: async (slug: string) => (slug === 'cup' ? { id: 't', slug, stages: state.stages } : null) }));
vi.mock('@/features/schedule/queries', () => ({ getScheduleView: async () => ({ season: { groups: state.groups } }) }));

import { GET as division } from './divisions/[divisionId]/route';
import { GET as groups } from './groups/route';
import { GET as playoffs } from './playoffs/route';

const params = { tournamentSlug: 'cup' };
const at = (path: string) => new Request(`https://x.test/cup${path}`);
const to = async (answer: Promise<Response>) => { const res = await answer; return [res.status, res.headers.get('location')]; };
const group = (id: string) => to(division(at(`/divisions/${id}`), { params: Promise.resolve({ ...params, divisionId: id }) }));
const list = (query = '') => to(groups(at(`/groups${query}`), { params: Promise.resolve(params) }));

describe('the old addresses of the tables', () => {
  beforeEach(() => { state.stages = [stage('groups'), stage('bracket', { type: 'single', teams: 8, visible: true })]; });

  it('lead to a group by its name, and to the tables for a group nobody has', async () => {
    expect(await group('division-1')).toEqual([307, '/cup/tables/elite']);
    expect(await list('?group=division-1')).toEqual([307, '/cup/tables/elite']);
    expect(await list('?group=division-1&noredirect=1')).toEqual([307, '/cup/tables/elite?noredirect=1']);
    expect(await group('nobody')).toEqual([307, '/cup/tables']);
    expect(await list()).toEqual([307, '/cup/tables']);
  });

  it('lead to the tables for the one group of a LAN qualifier: no second table with another ranking', async () => {
    state.stages = [stage('swiss', { format: 'lan-qualifier' })];
    expect(await group('swiss')).toEqual([307, '/cup/tables']);
    expect(await list('?group=swiss')).toEqual([307, '/cup/tables']);
    expect(await to(playoffs(at('/playoffs'), { params: Promise.resolve(params) }))).toEqual([307, '/cup/lan']);
  });

  it('are not there for a tournament nobody has', async () => {
    expect((await division(at('/divisions/x'), { params: Promise.resolve({ tournamentSlug: 'none', divisionId: 'x' }) })).status).toBe(404);
  });
});
