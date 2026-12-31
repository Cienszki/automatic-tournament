// Osiągnięcia: every achievement, the rarest largest, and who has it.

import { achievementsView } from '@/features/stats';
import { Achievements } from '@/features/stats/components/pages/Achievements';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('achievements');
export default pageOf(({ model }) => <Achievements view={achievementsView(model)} />);
