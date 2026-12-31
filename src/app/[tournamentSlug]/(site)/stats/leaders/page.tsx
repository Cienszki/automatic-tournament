// Liderzy: the best three of every statistic, and everybody after them.

import { leadersView } from '@/features/stats';
import { Leaders } from '@/features/stats/components/pages/Leaders';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('leaders');
export default pageOf(({ model }) => <Leaders view={leadersView(model)} />);
