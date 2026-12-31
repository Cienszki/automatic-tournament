// Wyżej czy niżej: who has more? The live game, until its new design is chosen (S17c).

import { HigherLowerPage } from '@/features/stats/components/games/GameStage';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('higher-lower');
export default pageOf(() => <HigherLowerPage />);
