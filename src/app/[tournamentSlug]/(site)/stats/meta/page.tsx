// Meta tygodnia: what each part of the season wanted.

import { metaView } from '@/features/stats';
import { Meta } from '@/features/stats/components/pages/Meta';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('meta');
export default pageOf(({ model, format }) => <Meta view={metaView(model, format)} />);
