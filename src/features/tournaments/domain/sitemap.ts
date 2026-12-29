// The sitemap's entries for the listed tournaments: their pages, how often they change and how
// much they matter. Pure, so the rules are tested without a database. The weights are the old
// site's. Only addresses that show a real screen are listed (WP-70, SCREENS.md): the tournament's
// home page, which holds the teams and stats sections, Terminarz (WP-09c; its steps and the matches
// are found from there), Tabela with the pages its format has (WP-09d) and the rules. Not listed: the addresses that redirect to a
// home-page section (/stats, /groups, /divisions, /playoffs, /about, /faq, /news), and /teams, which
// shows S12's retired view until WP-09e replaces it.

export type ChangeFrequency = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';

export interface ListedTournament {
  slug: string;
  formatPreset: 'league' | 'mmr-limited' | 'swiss';
  status: 'draft' | 'registration' | 'active' | 'completed' | 'archived';
  updatedAt: Date;
  /** The addresses Tabela has beside `/tables`, for example `/swiss`: the format decides. */
  tables?: readonly string[];
}

export interface SitemapEntry {
  url: string;
  /** ISO time: the entries are cached as JSON. */
  lastModified: string;
  changeFrequency: ChangeFrequency;
  priority: number;
}

interface PageDef { path: string; changeFrequency: ChangeFrequency; priority: number }

const PAGES: PageDef[] = [
  { path: '', changeFrequency: 'weekly', priority: 1.0 },
  { path: '/rules', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/schedule', changeFrequency: 'daily', priority: 0.9 },
  { path: '/tables', changeFrequency: 'daily', priority: 0.9 },
];
const TABLES_PAGE = { changeFrequency: 'daily', priority: 0.8 } as const;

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

export function sitemapEntries(baseUrl: string, tournaments: readonly ListedTournament[], now: Date): SitemapEntry[] {
  const entries: SitemapEntry[] = [
    { url: baseUrl, lastModified: now.toISOString(), changeFrequency: 'monthly', priority: 0.8 },
  ];
  for (const t of tournaments) {
    if (t.status === 'draft') continue;
    const weight = statusWeight(t.status);
    for (const page of [...PAGES, ...(t.tables ?? []).map((path): PageDef => ({ path, ...TABLES_PAGE }))]) {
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
