// Drużyna tygodnia, or kolejki where the tournament plays in rounds.

import { teamOfTheWeekView } from '@/features/stats';
import { TeamOfTheWeek } from '@/features/stats/components/pages/TeamOfTheWeek';
import { pageOf, titleOf } from '../page-of';

export { generateStaticParams } from '../page-of';
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;

export const generateMetadata = titleOf((rounds) => (rounds ? 'team-of-the-round' : 'team-of-the-week'));
export default pageOf(({ model, format }) => <TeamOfTheWeek view={teamOfTheWeekView(model, format)} />);
