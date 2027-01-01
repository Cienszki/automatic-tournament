// Rekordy: the best single game of every statistic, with its hero.

import { recordsView } from '@/features/stats';
import { Records } from '@/features/stats/components/pages/Records';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('records');
export default pageOf(({ model, links }) => <Records view={recordsView(model, links)} />);
