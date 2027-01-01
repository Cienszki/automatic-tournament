// Dotadle: guess the player, the hero or the team of the season. The live game, until its new design is chosen (S17c).

import { DotadlePage } from '@/features/stats/components/games/GameStage';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('dotadle');
export default pageOf(() => <DotadlePage />);
