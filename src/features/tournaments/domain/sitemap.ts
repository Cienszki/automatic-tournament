// The sitemap's entries for the listed tournaments: their pages, how often they change and how
// much they matter. Pure, so the rules are tested without a database. The weights are the old
// site's. Only addresses that show a real screen are listed (WP-70, SCREENS.md): the tournament's
// home page, Terminarz (WP-09c; its steps and the matches are found from there), Tabela with the
// pages its format has (WP-09d), Drużyny with every team's page (WP-09e), Statystyki (WP-09f; its
// pages are found from its tabs), the rules, and the prizes where the organizer shows them (elsewhere
// /prizes answers 404). Not listed: the addresses that redirect to a page listed here (/rankings,
// /groups, /divisions, /playoffs, /about, /faq, /news), a player's panel, which shows part of the
// team's page, and match preparation, a captain's tool.

export type ChangeFrequency = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';

export interface ListedTournament {
  slug: string;
  formatPreset: 'league' | 'mmr-limited' | 'swiss';
  status: 'draft' | 'registration' | 'active' | 'completed' | 'archived';
  updatedAt: Date;
  /** The addresses Tabela has beside `/tables`, for example `/swiss`: the format decides. */
  tables?: readonly string[];
  /** The tournament has a prizes page: the organizer shows the prizes, and they are more than Start has room for. */
  prizesEnabled: boolean;
}

export interface SitemapEntry {
  url: string;
  /** ISO time: the entries are cached as JSON. */
  lastModified: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

interface PageDef { path: string; changeFrequency: ChangeFrequency; priority: number; shown?: (t: ListedTournament) => boolean }

const PAGES: PageDef[] = [
  { path: '', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/rules', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/prizes', changeFrequency: 'weekly', priority: 0.5, shown: (t) => t.prizesEnabled },
  { path: '/schedule', changeFrequency: 'daily', priority: 0.9 },
  { path: '/tables', changeFrequency: 'daily', priority: 0.9 },
  { path: '/teams', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/stats', changeFrequency: 'daily', priority: 0.8 },
];
const tablesPage = (path: string): PageDef => ({ path, changeFrequency: 'daily', priority: 0.8 });
const teamPage = (slug: string): PageDef => ({ path: `/teams/${slug}`, changeFrequency: 'weekly', priority: 0.6 });

/** Running tournaments rank above finished ones. */
function statusWeight(status: ListedTournament['status']): number {
  switch (status) {
    case 'active':
    case 'registration': return 1.0;
    case 'completed': return 0.6;
    case 'archived': return 0.4;
    default: return 0.5;
  }
}

/** `teams`: each tournament's teams by their names in addresses, by the tournament's slug. */
export function sitemapEntries(baseUrl: string, tournaments: readonly ListedTournament[], now: Date, teams?: ReadonlyMap<string, readonly string[]>): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { url: baseUrl, lastModified: now.toISOString(), changeFrequency: 'monthly', priority: 0.8 },
  ];
  for (const t of tournaments) {
    if (t.status === 'draft') continue;
    const weight = statusWeight(t.status);
    for (const page of [...PAGES, ...(t.tables ?? []).map(tablesPage), ...(teams?.get(t.slug) ?? []).map(teamPage)]) {
      if (page.shown && !page.shown(t)) continue;
      entries.push({
        url: `${baseUrl}/${t.slug}${page.path}`,
        lastModified: t.updatedAt.toISOString(),
        changeFrequency: page.changeFrequency,
        priority: Math.round(page.priority * weight * 10) / 10,
      });
    }
  }
  return entries;
}
