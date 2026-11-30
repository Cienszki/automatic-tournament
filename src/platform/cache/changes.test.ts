import { describe, expect, it } from 'vitest';
import { invalidatesWholeTournament, isTournamentChange, tagsForChange, tagsForSlugChange, TOURNAMENT_CHANGES } from './changes';
import { tags, tournamentTags } from './tags';
import { fakeDataCache } from './testing';

const ID = 'HVwwRd87bSFsCzkph25p';

describe('tagsForChange', () => {
  it('invalidates the whole tournament for status, format, stages, theme, settings and an import', () => {
    for (const change of ['status', 'format', 'stages', 'theme', 'settings', 'import', 'everything'] as const) {
      expect(tagsForChange(ID, change)).toEqual([tags.tournament(ID)]);
      expect(invalidatesWholeTournament(change)).toBe(true);
    }
  });

  it('invalidates a result where it shows: the match, standings, bracket, stats and fantasy', () => {
    expect(tagsForChange(ID, 'results')).toEqual([
      tags.matches(ID), tags.standings(ID), tags.bracket(ID), tags.stats(ID), tags.fantasy(ID),
    ]);
  });

  it('invalidates teams, stats and players by their own kinds', () => {
    expect(tagsForChange(ID, 'teams')).toEqual([tags.teams(ID)]);
    expect(tagsForChange(ID, 'stats')).toEqual([tags.stats(ID), tags.fantasy(ID)]);
    expect(tagsForChange(ID, 'players')).toEqual([tags.teams(ID), tags.stats(ID)]);
    expect(tagsForChange(ID, 'schedule')).toEqual([tags.matches(ID)]);
  });

  it('names each tag once for several changes, and the whole tournament wins over kinds', () => {
    expect(tagsForChange(ID, 'results', 'schedule')).toHaveLength(5);
    expect(tagsForChange(ID, 'results', 'status')).toEqual([tags.tournament(ID)]);
  });

  it('refuses an empty list, which would refresh nothing', () => {
    expect(() => tagsForChange(ID)).toThrow(/at least one/);
  });

  it('gives every change at least one tag of this tournament and none of another', () => {
    for (const change of TOURNAMENT_CHANGES) {
      const list = tagsForChange(ID, change);
      expect(list.length).toBeGreaterThan(0);
      for (const tag of list) expect(tag.startsWith(`t:${ID}`)).toBe(true);
    }
  });

  it('adds the slug lookups after a slug change', () => {
    expect(tagsForSlugChange(ID, 'old-slug', 'new-slug')).toEqual([tags.tournament(ID), 'slug:old-slug', 'slug:new-slug']);
  });

  it('recognizes change names', () => {
    expect(isTournamentChange('results')).toBe(true);
    expect(isTournamentChange('core')).toBe(false);
    expect(isTournamentChange('constructor')).toBe(false);
  });
});

describe('a change refreshes exactly the queries that read it', () => {
  it('a status change refreshes a query tagged only with stats, teams and matches (the stats dataset)', async () => {
    const cache = fakeDataCache();
    let version = 1;
    const dataset = cache.cachedQuery(async (id: string) => ({ id, version }), {
      name: 'test.dataset', tags: (id) => tournamentTags(id, 'stats', 'teams', 'matches'),
    });
    await dataset(ID);
    version = 2;
    cache.invalidate(tagsForChange(ID, 'teams'));
    expect(await dataset(ID)).toEqual({ id: ID, version: 2 });
    version = 3;
    cache.invalidate(tagsForChange(ID, 'status'));
    expect(await dataset(ID)).toEqual({ id: ID, version: 3 });
  });

  it('a result leaves the team list cached', async () => {
    const cache = fakeDataCache();
    let version = 1;
    const teamList = cache.cachedQuery(async (id: string) => ({ id, version }), {
      name: 'test.teams', tags: (id) => tournamentTags(id, 'teams'),
    });
    await teamList(ID);
    version = 2;
    cache.invalidate(tagsForChange(ID, 'results'));
    expect(await teamList(ID)).toEqual({ id: ID, version: 1 });
    expect(cache.misses()).toBe(1);
  });
});
