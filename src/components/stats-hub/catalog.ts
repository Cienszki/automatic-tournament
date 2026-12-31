// The old stats hub's views. The site shows none of them any more (WP-09f: src/features/stats); only the
// navigation prototype's version "Obecna" does, and they leave with it.
//
// Every view the stats hub can show: its title (shown in the hub header), where it sits
// (overview gallery, "play" column or the advanced index), and a lazy loader. Kept free of the
// views' own code so the hub and the preloader can read it without pulling any view in.

import type { ComponentType } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowUpDown, Award, Ban, ChartCandlestick, ChartNoAxesColumn, CircleHelp, Clapperboard, ClipboardList, Crosshair, Crown, Fingerprint,
  Flag, Flame, FlaskConical, Grid3x3, History, LayoutGrid, ListOrdered, Map as MapIcon, Medal, Sparkles, Swords,
  TrendingUp, Trophy, UserSearch, Users,
} from 'lucide-react';
import type { Model } from '@/lib/stats-lab/derive';
import { STATS_PAGES, statsPageTitle, type PageGroup, type StatsPageInfo } from '@/features/stats/domain/pages';
import type { Asset } from './assets';

export type ViewModule = { default: ComponentType; assets?: (model: Model) => Asset[] };

export type { PageGroup } from '@/features/stats/domain/pages';

export interface StatsPage extends StatsPageInfo {
  icon: LucideIcon;
  load: () => Promise<ViewModule>;
}

/** Each page's icon and code; its words are in STATS_PAGES (src/features/stats/domain/pages.ts). */
const VIEWS: Record<string, Pick<StatsPage, 'icon' | 'load'>> = {
  rankingi: { icon: Trophy, load: () => import('./pages/Rankings') },
  rekordy: { icon: Medal, load: () => import('@/components/stats-lab/designs/D01Records') },
  liderzy: { icon: Crown, load: () => import('@/components/stats-lab/designs/D02Podium') },
  bohaterowie: { icon: Swords, load: () => import('@/components/stats-lab/designs/D03HeroMosaic') },
  'druzyna-tygodnia': { icon: MapIcon, load: () => import('@/components/stats-lab/designs/D15TeamOfWeek') },
  osiagniecia: { icon: Award, load: () => import('@/components/stats-lab/designs/D08Achievements') },
  elo: { icon: TrendingUp, load: () => import('@/components/stats-lab/designs/D23Elo') },
  dotadle: { icon: Grid3x3, load: () => import('./pages/games').then((m) => ({ default: m.DotadleView })) },
  'kto-to': { icon: CircleHelp, load: () => import('./pages/games').then((m) => ({ default: m.WhoIsItView })) },
  'wyzej-nizej': { icon: ArrowUpDown, load: () => import('./pages/games').then((m) => ({ default: m.HigherLowerView })) },
  dossier: { icon: UserSearch, load: () => import('@/components/stats-lab/designs/D16Dossier') },
  gielda: { icon: ChartCandlestick, load: () => import('@/components/stats-lab/designs/D21Stocks') },
  tiery: { icon: ListOrdered, load: () => import('@/components/stats-lab/designs/D22TierList') },
  blizniacy: { icon: Users, load: () => import('@/components/stats-lab/designs/D75Twins') },
  wyscig: { icon: Flag, load: () => import('@/components/stats-lab/designs/D17Race') },
  odciski: { icon: Fingerprint, load: () => import('@/components/stats-lab/designs/D07Fingerprints') },
  kolekcja: { icon: LayoutGrid, load: () => import('./pages/TeamHeroes') },
  draft: { icon: Ban, load: () => import('@/components/stats-lab/designs/D11Draft') },
  meta: { icon: Flame, load: () => import('@/components/stats-lab/designs/D59Meta') },
  konstelacja: { icon: Sparkles, load: () => import('@/components/stats-lab/designs/D12Constellation') },
  historie: { icon: Clapperboard, load: () => import('@/components/stats-lab/designs/D10Stories') },
  kronika: { icon: History, load: () => import('@/components/stats-lab/designs/D26RecordChronicle') },
  laboratorium: { icon: FlaskConical, load: () => import('@/components/stats-lab/designs/D09Lab') },
};

export const PAGES: StatsPage[] = STATS_PAGES.map((p) => ({ ...p, ...VIEWS[p.id] }));

export const PAGE_BY_ID = new Map(PAGES.map(p => [p.id, p]));

export const GROUP_LABEL: Record<PageGroup, string> = {
  main: 'Przegląd',
  play: 'Zagraj',
  players: 'Gracze',
  teams: 'Drużyny',
  heroes: 'Bohaterowie i draft',
  records: 'Rekordy i dane',
};

export const ADVANCED_GROUPS: PageGroup[] = ['players', 'teams', 'heroes', 'records'];

/** The two hub screens that are not pages of their own */
export const OVERVIEW = { id: 'przeglad', title: 'Statystyki', icon: ChartNoAxesColumn } as const;
export const ADVANCED = { id: 'zaawansowane', title: 'Zaawansowane', icon: FlaskConical } as const;

/**
 * The captains' match-preparation tool (draft prep, "Briefing" version). A view of the hub, but
 * not one of PAGES: it loads its own data per match, so the preloader leaves it alone.
 */
export const MATCH_PREP = {
  id: 'przygotowanie', title: 'Przygotowanie do meczu', blurb: 'Nowe narzędzie dla kapitanów', icon: ClipboardList,
  load: () => import('@/components/draft-prep/pages/P2Briefing'),
} as const;

/** Old standalone route of the tool — only the unused overview variants (overviews/) still link it */
export const MATCH_PREP_PATH = '/draft-prep-2';

/** The page's title for this tournament type (league and Swiss play in rounds, not weeks) */
export const pageTitle: (p: StatsPage, type?: string) => string = statsPageTitle;
