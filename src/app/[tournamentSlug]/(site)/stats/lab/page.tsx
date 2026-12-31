// Laboratorium: any two statistics on a chart, or all of them as a table.

import { labView } from '@/features/stats';
import { Lab } from '@/features/stats/components/pages/lab/Lab';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('lab');
export default pageOf(({ model }) => <Lab view={labView(model)} />);
