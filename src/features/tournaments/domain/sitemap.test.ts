import { describe, expect, it } from 'vitest';
import { sitemapEntries, type ListedTournament } from './sitemap';

const NOW = new Date('2026-11-20T12:00:00.000Z');
const UPDATED = new Date('2026-11-01T10:00:00.000Z');
const t = (o: Partial<ListedTournament>): ListedTournament => ({ slug: 'liga', formatPreset: 'swiss', status: 'active', updatedAt: UPDATED, prizesEnabled: false, ...o });

describe('sitemapEntries', () => {
  it('lists the home page alone when there are no tournaments', () => {
    expect(sitemapEntries('https://example.org', [], NOW)).toEqual([
      { url: 'https://example.org', lastModified: NOW.toISOString(), changeFrequency: 'monthly', priority: 0.8 },
    ]);
  });

  it("lists a tournament's home page, rules, schedule, tables, teams and statistics, dated by its last change", () => {
    const entries = sitemapEntries('https://example.org', [t({})], NOW, new Map([['liga', ['ogc', 'psy']]]));
    expect(entries.map((e) => e.url)).toEqual([
      'https://example.org', ...['', '/rules', '/schedule', '/tables', '/teams', '/stats', '/teams/ogc', '/teams/psy'].map((path) => `https://example.org/liga${path}`),
    ]);
    expect(entries[1]).toEqual({ url: 'https://example.org/liga', lastModified: UPDATED.toISOString(), changeFrequency: 'weekly', priority: 1 });
    expect(entries[2]).toEqual({ url: 'https://example.org/liga/rules', lastModified: UPDATED.toISOString(), changeFrequency: 'monthly', priority: 0.7 });
  });

  it('lists the pages Tabela has in the format of the tournament', () => {
    const entries = sitemapEntries('https://x.org', [t({ tables: ['/swiss', '/lan'] }), t({ slug: 'inna' })], NOW);
    expect(entries.map((e) => e.url).filter((u) => /swiss|lan/.test(u))).toEqual(['https://x.org/liga/swiss', 'https://x.org/liga/lan']);
  });

  it('lists the prizes only where the organizer shows them', () => {
    const urls = sitemapEntries('https://x.org', [t({ slug: 'a', prizesEnabled: true }), t({ slug: 'b' })], NOW).map((e) => e.url);
    expect(urls.filter((u) => u.endsWith('/prizes'))).toEqual(['https://x.org/a/prizes']);
  });

  it('lists no address that redirects or shows a retired view, whatever the format', () => {
    const formats: ListedTournament['formatPreset'][] = ['league', 'mmr-limited', 'swiss'];
    const urls = sitemapEntries('https://x.org', formats.map((formatPreset) => t({ slug: formatPreset, formatPreset })), NOW).map((e) => e.url);
    for (const gone of ['/rankings', '/prep', '/groups', '/divisions', '/playoffs', '/about', '/faq', '/news', '/format-lan']) {
      expect(urls.filter((u) => u.endsWith(gone))).toEqual([]);
    }
    expect(urls).toHaveLength(1 + 6 * formats.length);
  });

  it('weights finished tournaments lower and leaves drafts out', () => {
    const entries = sitemapEntries('https://x.org', [t({ slug: 'done', status: 'completed' }), t({ slug: 'old', status: 'archived' }), t({ slug: 'wip', status: 'draft' })], NOW);
    expect(entries.find((e) => e.url === 'https://x.org/done')?.priority).toBe(0.6);
    expect(entries.find((e) => e.url === 'https://x.org/old/rules')?.priority).toBe(0.3);
    expect(entries.some((e) => e.url.includes('/wip'))).toBe(false);
  });
});
