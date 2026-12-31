// /sitemap.xml, generated on request from the database and kept for an hour (WP-03). It is never
// built ahead: a build reads no database. Without DATABASE_URL, or when the database cannot be
// reached, it lists only the home page and says why in the log.
import type { MetadataRoute } from 'next';
import { unstable_cache } from 'next/cache';
import { listPrizesOnStart } from '@/features/content/queries';
import { pathOf } from '@/features/site';
import { shapeOf, tablesPlaces, type StageSettings } from '@/features/tables';
import { sitemapEntries } from '@/features/tournaments';
import { listTeamSlugs } from '@/features/site/queries';
import { listListedTournaments } from '@/features/tournaments/queries';
import { log } from '@/platform/log';
import { siteUrl } from '@/platform/origins';

export const dynamic = 'force-dynamic';

const ONE_HOUR = 3600;

/** Tabela's own pages beside `/tables`; a bracket only once the signing up is over. */
const tablesPages = ({ stages, status }: { stages: readonly StageSettings[]; status: string }) =>
  tablesPlaces(shapeOf(stages)).filter((p) => p.kind !== 'tables' && (p.kind === 'swiss' || status !== 'registration')).map(pathOf);

const cachedEntries = unstable_cache(
  async (baseUrl: string) => {
    const [tournaments, teams, onStart] = await Promise.all([listListedTournaments(), listTeamSlugs(), listPrizesOnStart()]);
    return sitemapEntries(baseUrl, tournaments.map((t) => ({ ...t, tables: tablesPages(t), prizesEnabled: t.prizesEnabled && !onStart.has(t.slug) })), new Date(), teams);
  },
  ['sitemap-entries'],
  { revalidate: ONE_HOUR, tags: ['sitemap'] },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteUrl();
  if (!process.env.DATABASE_URL) {
    log.warn('sitemap.no_database', { reason: 'DATABASE_URL is not set' });
    return sitemapEntries(baseUrl, [], new Date());
  }
  try {
    return await cachedEntries(baseUrl);
  } catch (error) {
    log.error('sitemap.read_failed', { error: error instanceof Error ? error.message : String(error) });
    return sitemapEntries(baseUrl, [], new Date());
  }
}
