// Kronika rekordów: how each record fell, step by step.

import { chronicleView } from '@/features/stats';
import { Chronicle } from '@/features/stats/components/pages/Chronicle';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('chronicle');
export default pageOf(({ model, links }) => <Chronicle view={chronicleView(model, links)} />);
