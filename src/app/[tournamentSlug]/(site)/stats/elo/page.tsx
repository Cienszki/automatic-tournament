// Ranking Elo: every team's rating through the season.

import { eloView } from '@/features/stats';
import { Elo } from '@/features/stats/components/pages/elo/Elo';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('elo');
export default pageOf(({ model, format, links }) => <Elo view={eloView(model, format, links)} />);
