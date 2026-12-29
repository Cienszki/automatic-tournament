// An old edition sends its visitors to the next one, but keeps the addresses of its own things: the
// next edition has no such match or step, and a shared link names it.
import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TournamentRedirect } from './TournamentRedirect';

const nav = vi.hoisted(() => ({ path: '/pdl', query: '', replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.path, useRouter: () => ({ replace: nav.replace }), useSearchParams: () => new URLSearchParams(nav.query),
}));
vi.mock('@/context/TournamentContext', () => ({ useTournament: () => ({ tournament: { redirectToSlug: 'pdl-s2' }, tournamentSlug: 'pdl' }) }));

const goesTo = (path: string, query = '') => {
  Object.assign(nav, { path, query });
  render(<TournamentRedirect />).unmount();
  return nav.replace.mock.calls.at(-1)?.[0] ?? null;
};
beforeEach(() => { nav.replace.mockReset(); });

describe('the redirect to the next edition', () => {
  it.each([['/pdl', '/pdl-s2'], ['/pdl/teams', '/pdl-s2/teams'], ['/pdl/schedule', '/pdl-s2/schedule']])('%s goes to %s', (from, to) => {
    expect(goesTo(from)).toBe(to);
  });

  it('keeps the query, and stays with ?noredirect=1 and in the admin panel', () => {
    expect(goesTo('/pdl', 'view=stats')).toBe('/pdl-s2?view=stats');
    nav.replace.mockReset();
    expect(goesTo('/pdl/teams', 'noredirect=1')).toBeNull();
    expect(goesTo('/pdl/admin')).toBeNull();
    expect(goesTo('/pdl-s2/teams')).toBeNull();
  });

  it.each(['/pdl/schedule/matchday-2', '/pdl/matches/bociarnia-vs-ogc', '/pdl/teams/bociarnia', '/pdl/teams/bociarnia/players/x'])('%s stays', (path) => {
    expect(goesTo(path)).toBeNull();
  });
});
