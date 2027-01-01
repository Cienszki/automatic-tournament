import { afterEach, describe, expect, it, vi } from 'vitest';

const shell = vi.hoisted(() => ({ current: null as null | { features: Record<string, { enabled: boolean }> } }));
vi.mock('react', async () => ({ ...(await vi.importActual<typeof import('react')>('react')), cache: <T>(read: T) => read }));
vi.mock('@/features/tournaments/queries', () => ({ getPublicTournamentShell: async () => shell.current }));
import { onlyWith } from './load-shell';

const open = (feature: Parameters<typeof onlyWith>[0]) => onlyWith(feature)({ children: 'the page', params: Promise.resolve({ tournamentSlug: 'pdl-s2' }) });
afterEach(() => { shell.current = null; });

describe('the layout of a page the organizer switches on', () => {
  it('answers 404 where it is off', async () => {
    shell.current = { features: { cards: { enabled: true }, pickem: { enabled: false }, fantasy: { enabled: true } } };
    await expect(open('cards')).resolves.toBe('the page');
    await expect(open('fantasy')).resolves.toBe('the page');
    await expect(open('pickem')).rejects.toThrow(/404|NOT_FOUND/);
  });

  it('answers 404 for a tournament nobody may see', async () => {
    await expect(open('cards')).rejects.toThrow(/404|NOT_FOUND/);
  });
});
