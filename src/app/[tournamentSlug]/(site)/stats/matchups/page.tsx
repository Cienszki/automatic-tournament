// Duety i kontry: a hero's best company and hardest rivals.

import { matchupsView } from '@/features/stats';
import { Matchups } from '@/features/stats/components/pages/Matchups';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('matchups');
export default pageOf(({ model }) => <Matchups view={matchupsView(model)} />);
