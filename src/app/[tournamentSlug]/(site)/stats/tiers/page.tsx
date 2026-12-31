// Lista tierów: heroes and players in five tiers, or in the visitor's own.

import { tiersView } from '@/features/stats';
import { Tiers } from '@/features/stats/components/pages/tiers/Tiers';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('tiers');
export default pageOf(({ model }) => <Tiers view={tiersView(model)} />);
