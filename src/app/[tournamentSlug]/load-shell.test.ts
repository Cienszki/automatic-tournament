import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  shells: {} as Record<string, { features: Record<string, { enabled: boolean }> }>, drafts: [] as string[],
  headers: {} as Record<string, string>, full: false, counted: 0,
}));
/** One render: what React keeps for it, forgotten before the next one. */
const render = vi.hoisted(() => ({ kept: new Map<unknown, Map<string, unknown>>() }));
vi.mock('react', async () => ({
  ...(await vi.importActual<typeof import('react')>('react')),
  cache: <A extends unknown[], T>(read: (...args: A) => T) => (...args: A): T => {
    const own = render.kept.get(read) ?? new Map<string, unknown>();
    render.kept.set(read, own);
    const key = JSON.stringify(args);
    if (!own.has(key)) own.set(key, read(...args));
    return own.get(key) as T;
  },
}));
vi.mock('@/features/tournaments/queries', () => ({
  getPublicTournamentShell: async (slug: string) => state.shells[slug] ?? null,
  isSlugTaken: async (slug: string) => slug in state.shells || state.drafts.includes(slug),
}));
vi.mock('next/headers', () => ({ headers: async () => new Headers(state.headers) }));
vi.mock('@/platform/http', () => ({ countMadeUp: async () => { state.counted += 1; if (state.full) throw new Error('used up'); } }));
import { countUnknown, loadShell, noTournament, nothingHere, onlyWith } from './load-shell';

const NOT_FOUND = /404|NOT_FOUND/;
const open = (feature: Parameters<typeof onlyWith>[0]) => onlyWith(feature)({ children: 'the page', params: Promise.resolve({ tournamentSlug: 'pdl-s2' }) });
beforeEach(() => { render.kept.clear(); Object.assign(state, { shells: {}, drafts: [], headers: {}, full: false, counted: 0 }); });

describe('the layout of a page the organizer switches on', () => {
  it('answers 404 where it is off', async () => {
    state.shells['pdl-s2'] = { features: { cards: { enabled: true }, pickem: { enabled: false }, fantasy: { enabled: true } } };
    await expect(open('cards')).resolves.toBe('the page');
    await expect(open('fantasy')).resolves.toBe('the page');
    await expect(open('pickem')).rejects.toThrow(NOT_FOUND);
  });

  it('answers 404 for a tournament nobody may see', async () => {
    await expect(open('cards')).rejects.toThrow(NOT_FOUND);
  });
});

// Next gives a stored page no headers (`force-static`), and every request it answers itself has some.
describe('the made-up addresses that are counted', () => {
  const there = { features: {} };

  it('are a tournament nobody has, once a render', async () => {
    await expect(noTournament('nobody')).rejects.toThrow(NOT_FOUND);
    await expect(noTournament('nobody')).rejects.toThrow(NOT_FOUND);
    expect(state.counted).toBe(1);
  });

  it('are a name the tournament does not have, once a render', async () => {
    state.shells['pdl-s2'] = there;
    await expect(nothingHere('pdl-s2')).rejects.toThrow(NOT_FOUND);
    await countUnknown('pdl-s2');
    expect(state.counted).toBe(1);
  });

  it('are not those whose answer nothing stores', async () => {
    state.headers = { host: 'dota2inhouse.pl' };
    await expect(noTournament('nobody')).rejects.toThrow(NOT_FOUND);
    expect(state.counted).toBe(0);
  });

  it('are not counted by reading the tournament: an API route and a layout do that too', async () => {
    expect(await loadShell('nobody')).toBeNull();
    expect(state.counted).toBe(0);
  });

  it('are counted by the layout for a made-up tournament, not by the page in it again', async () => {
    await expect(nothingHere('nobody')).rejects.toThrow(NOT_FOUND);
    await countUnknown('nobody');
    expect(state.counted).toBe(0);
  });

  it('are never those of a draft, which stay a 404 when the limit is used up', async () => {
    Object.assign(state, { drafts: ['pdl-s3'], full: true });
    await expect(noTournament('pdl-s3')).rejects.toThrow(NOT_FOUND);
    await expect(nothingHere('pdl-s3')).rejects.toThrow(NOT_FOUND);
    expect(state.counted).toBe(0);
  });

  it('fail when the limit is used up, so that nothing stores them', async () => {
    Object.assign(state, { shells: { 'pdl-s2': there }, full: true });
    await expect(noTournament('nobody')).rejects.toThrow('used up');
    render.kept.clear();
    await expect(nothingHere('pdl-s2')).rejects.toThrow('used up');
  });
});
