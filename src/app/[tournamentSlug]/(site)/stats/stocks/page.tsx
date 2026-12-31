// Giełda graczy: everybody's form as a price.

import { stocksView } from '@/features/stats';
import { Stocks } from '@/features/stats/components/pages/Stocks';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('stocks');
export default pageOf(({ model }) => <Stocks view={stocksView(model)} />);
