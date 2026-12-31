// Bohaterowie: every hero of the season's drafts.

import { heroesView } from '@/features/stats';
import { Heroes } from '@/features/stats/components/pages/Heroes';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('heroes');
export default pageOf(({ model }) => <Heroes view={heroesView(model)} />);
