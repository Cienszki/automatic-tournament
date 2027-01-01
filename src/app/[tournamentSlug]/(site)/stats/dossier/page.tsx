// Dossier gracza: a player's numbers and games.

import { dossierView } from '@/features/stats';
import { Dossier } from '@/features/stats/components/pages/Dossier';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf('dossier');
export default pageOf(({ model, links }) => <Dossier view={dossierView(model, links)} />);
