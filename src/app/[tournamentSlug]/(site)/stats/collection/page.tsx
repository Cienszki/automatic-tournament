// Kolekcja bohaterów: the heroes each team has played.

import { collectionView } from '@/features/stats';
import { Collection } from '@/features/stats/components/pages/Collection';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('collection');
export default pageOf(({ model }) => <Collection view={collectionView(model)} />);
