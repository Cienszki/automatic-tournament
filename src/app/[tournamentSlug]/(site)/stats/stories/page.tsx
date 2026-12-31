// Historie: the season's best moments, one at a time.

import { storiesView } from '@/features/stats';
import { Stories } from '@/features/stats/components/pages/Stories';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('stories');
export default pageOf(({ model }) => <Stories view={storiesView(model)} />);
