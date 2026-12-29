// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { listRules } from '@/features/content/queries';
import { importedDb, TOURNAMENT_ID } from '@/features/stats/testing/imported';
import type { TestDb } from '@/platform/db/testing';

const state = vi.hoisted(() => ({ db: null as unknown, discord: null as string | null }));
vi.mock('@/platform/db/client', () => ({ getDb: () => state.db }));
vi.mock('@/platform/cache', async () => {
  const actual = await vi.importActual<typeof import('@/platform/cache')>('@/platform/cache');
  const { fakeDataCache } = await vi.importActual<typeof import('@/platform/cache/testing')>('@/platform/cache/testing');
  return { ...actual, cachedQuery: fakeDataCache().cachedQuery };
});
vi.mock('../../load-shell', async () => {
  const { getPublicTournamentShell } = await import('@/features/tournaments/queries');
  return {
    loadShell: async (slug: string) => {
      const shell = await getPublicTournamentShell(slug);
      return shell && state.discord ? { ...shell, presentation: { ...shell.presentation, links: { ...shell.presentation.links, discord: state.discord } } } : shell;
    },
  };
});

const { loadRulesPage } = await import('./load');

describe('the rules page', () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await importedDb(['pdl-s2']);
    state.db = t.db;
  }, 120_000);
  afterAll(() => t.close());

  it('has the whole rulebook, its sections numbered and every rule with its text', async () => {
    const book = await listRules(t.db, TOURNAMENT_ID['pdl-s2']);
    expect(book).toHaveLength(15);
    expect(book.map((s) => s.number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(book.flatMap((s) => s.rules).every((r) => r.body.trim().length > 0)).toBe(true);
  });

  it('opens at a section by its word or its id, and not at one that is not there', async () => {
    const [, second] = (await loadRulesPage('pdl-s2'))!.book;
    expect((await loadRulesPage('pdl-s2'))!.section).toBeUndefined();
    expect((await loadRulesPage('pdl-s2', second.slug))!.section?.id).toBe(second.id);
    expect((await loadRulesPage('pdl-s2', second.id))!.section?.slug).toBe(second.slug);
    expect(await loadRulesPage('pdl-s2', 'nie-ma-takiej')).toBeNull();
    expect(await loadRulesPage('no-such')).toBeNull();
  });

  it("leads to the organizer's Discord only over https", async () => {
    const own = (await loadRulesPage('pdl-s2'))!.discord;
    expect(own).toMatch(/^https:\/\/discord/);
    for (const [given, shown] of [['javascript:alert(1)', null], ['discord.gg/x', 'https://discord.gg/x']]) {
      state.discord = given;
      expect((await loadRulesPage('pdl-s2'))!.discord).toBe(shown);
    }
    state.discord = null;
  });

  it("asks for the files of the rules' own font", async () => {
    const { fonts } = (await loadRulesPage('pdl-s2'))!;
    expect(fonts.length).toBeGreaterThan(0);
    expect(fonts.every((f) => f.type?.startsWith('font/'))).toBe(true);
  });
});
