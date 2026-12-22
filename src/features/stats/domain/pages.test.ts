// The stats hub's catalogue reads its pages' words from here (WP-09b split them from the pages'
// icons and code): the same 23 pages in the same order, each with its icon and code, and the round
// title for tournaments that play in rounds.
import { describe, expect, it } from 'vitest';
import { PAGES, PAGE_BY_ID, pageTitle } from '@/components/stats-hub/catalog';
import { STATS_PAGES, statsPageTitle } from './pages';

describe('the stats pages', () => {
  it('are the catalogue’s pages, in its order, each with an icon and its code', () => {
    expect(PAGES.map((p) => p.id)).toEqual(STATS_PAGES.map((p) => p.id));
    expect(PAGES).toHaveLength(23);
    for (const p of PAGES) {
      expect(typeof p.load, p.id).toBe('function');
      expect(p.icon, p.id).toBeTruthy();
    }
    expect(PAGE_BY_ID.get('rekordy')).toMatchObject({ title: 'Rekordy', group: 'main', blurb: 'Najlepsze pojedyncze występy i kto ich goni' });
  });

  it('use the round title where a tournament plays in rounds', () => {
    const week = STATS_PAGES.find((p) => p.id === 'druzyna-tygodnia')!;
    expect(statsPageTitle(week, 'league')).toBe('Drużyna kolejki');
    expect(statsPageTitle(week, 'swiss')).toBe('Drużyna kolejki');
    expect(statsPageTitle(week, 'mmr-limited')).toBe('Drużyna tygodnia');
    expect(pageTitle(PAGE_BY_ID.get('druzyna-tygodnia')!, 'league')).toBe('Drużyna kolejki');
  });
});
