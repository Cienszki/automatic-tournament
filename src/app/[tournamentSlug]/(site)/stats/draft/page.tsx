// Pokój draftu: what is taken at each step.

import { draftView } from '@/features/stats';
import { Draft } from '@/features/stats/components/pages/Draft';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('draft');
export default pageOf(({ model }) => <Draft view={draftView(model)} />);
