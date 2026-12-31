// Statystyki opens on Przegląd: the season's best of everything, and what the last round changed.

import { overviewView } from '@/features/stats';
import { Overview } from '@/features/stats/components/pages/overview/Overview';
import { pageOf, titleOf } from './page-of';

export { generateStaticParams } from './page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('overview');
export default pageOf(({ model, format, links, rivals, next }) => <Overview view={overviewView(model, format, links, rivals, next)} />);
