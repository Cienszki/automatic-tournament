// Statystyki opens on Przegląd: the season's best of everything and what the last round changed; before
// the first game, what the organizer's earlier editions left behind.

import { overviewView } from '@/features/stats';
import { Before } from '@/features/stats/components/pages/overview/Before';
import { Overview } from '@/features/stats/components/pages/overview/Overview';
import { pageOf, titleOf } from './page-of';
import { loadPast } from './past';

export { generateStaticParams } from './page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('overview');
export default pageOf(
  ({ model, format, links, rivals, next }) => <Overview view={overviewView(model, format, links, rivals, next)} />,
  async ({ shell }) => { const past = await loadPast(shell.id); return past && <Before view={past} />; },
);
