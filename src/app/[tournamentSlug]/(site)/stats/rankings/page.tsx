// Rankingi: the best players of each position and the best teams by fantasy points.

import { rankingsView } from '@/features/stats';
import { Rankings } from '@/features/stats/components/pages/Rankings';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('rankings');
export default pageOf(({ model }) => <Rankings lists={rankingsView(model)} />);
