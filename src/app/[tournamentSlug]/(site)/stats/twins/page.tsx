// Bliźniacy: who plays like whom.

import { twinsView } from '@/features/stats';
import { Twins } from '@/features/stats/components/pages/Twins';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('twins');
export default pageOf(({ model }) => <Twins view={twinsView(model)} />);
