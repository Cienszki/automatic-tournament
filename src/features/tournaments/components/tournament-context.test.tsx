// The seeded TournamentProvider (src/context/TournamentContext.tsx): the old API, fed by the server,
// fetching nothing.
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TournamentProvider, useTournament, useTournamentType } from '@/context/TournamentContext';
import type { TournamentConfig } from '@/types/tournament';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
vi.mock('@/lib/firebase', () => { throw new Error('the provider must not load the Firebase data SDK'); });
vi.mock('@/lib/api/tournaments', () => { throw new Error('the provider must not read tournaments from Firestore'); });

const tournament = {
  id: 'iqsu1EY1Bj7zAeRYjTkj', slug: 'pdl-s2', name: 'PDL S2', type: 'swiss', status: 'active',
  theme: { primaryColor: '#8B1538' },
} as unknown as TournamentConfig;

let ctx: ReturnType<typeof useTournament> | null = null;
let kind: ReturnType<typeof useTournamentType> | null = null;
function Probe() {
  ctx = useTournament();
  kind = useTournamentType();
  return <span>{ctx.tournament?.name ?? 'none'}</span>;
}

afterEach(() => {
  ctx = null;
  kind = null;
  refresh.mockReset();
});

describe('TournamentProvider', () => {
  it('serves the tournament the server gave it at once, with no loading state and no fetch', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<TournamentProvider tournament={tournament}><Probe /></TournamentProvider>);
    expect(screen.getByText('PDL S2')).toBeTruthy();
    expect(ctx).toMatchObject({ tournamentSlug: 'pdl-s2', isLoading: false, error: null, isLegacyTournament: false });
    expect(ctx?.theme.primaryColor).toBe('#8B1538');
    expect(kind).toMatchObject({ isSwiss: true, isLeague: false, type: 'swiss' });
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('builds the tournament paths as before', () => {
    render(<TournamentProvider tournament={tournament}><Probe /></TournamentProvider>);
    expect(ctx?.getTournamentPath('')).toBe('/pdl-s2');
    expect(ctx?.getTournamentPath('/')).toBe('/pdl-s2');
    expect(ctx?.getTournamentPath('/teams')).toBe('/pdl-s2/teams');
    expect(ctx?.getTournamentPath('rules')).toBe('/pdl-s2/rules');
  });

  it('holds no tournament and the default theme outside a tournament', () => {
    render(<TournamentProvider><Probe /></TournamentProvider>);
    expect(screen.getByText('none')).toBeTruthy();
    expect(ctx).toMatchObject({ tournament: null, tournamentSlug: null, tournaments: [] });
    expect(ctx?.theme.primaryColor).toBeTruthy();
    expect(ctx?.getTournamentPath('/teams')).toBe('/teams');
  });

  it('marks Letnia, whose old pages read its data outside tournaments/{id}', () => {
    render(<TournamentProvider tournament={{ ...tournament, slug: 'letnia' }}><Probe /></TournamentProvider>);
    expect(ctx?.isLegacyTournament).toBe(true);
  });

  it('lets an old admin page replace the tournament for this view, and asks the server again on refetch', async () => {
    render(<TournamentProvider tournament={tournament}><Probe /></TournamentProvider>);
    act(() => ctx?.setTournament({ ...tournament, name: 'Saved' }));
    expect(screen.getByText('Saved')).toBeTruthy();
    await act(async () => { await ctx?.refetchTournament(); });
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.getByText('PDL S2')).toBeTruthy();
  });

  it('drops a replacement when the server sends another tournament', () => {
    const { rerender } = render(<TournamentProvider tournament={tournament}><Probe /></TournamentProvider>);
    act(() => ctx?.setTournament({ ...tournament, name: 'Saved' }));
    rerender(<TournamentProvider tournament={{ ...tournament, id: 'other', slug: 'wiosenna', name: 'Wiosenna' }}><Probe /></TournamentProvider>);
    expect(screen.getByText('Wiosenna')).toBeTruthy();
  });
});
