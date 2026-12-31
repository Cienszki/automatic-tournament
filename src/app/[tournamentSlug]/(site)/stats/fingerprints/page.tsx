// Odciski drużyn: how each team plays.

import { fingerprintsView } from '@/features/stats';
import { Fingerprints } from '@/features/stats/components/pages/Fingerprints';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('fingerprints');
export default pageOf(({ model }) => <Fingerprints view={fingerprintsView(model)} />);
