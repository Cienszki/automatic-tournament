// Regulamin (NAVIGATION.md section 3): the rulebook, server-rendered in the frame.

import type { Metadata } from 'next';
import { rulesMetadata, RulesPage } from './RulesPage';

// Rendered on the first request, then served from the cache until a tag of its data is invalidated
// (docs/overhaul/spikes/WP-08.md); a build reads no database.
export const dynamic = 'force-static';
export const revalidate = false;
export const dynamicParams = true;
export function generateStaticParams(): { tournamentSlug: string }[] {
  return [];
}

type Props = { params: Promise<{ tournamentSlug: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => rulesMetadata(await params);

export default async function Page({ params }: Props) {
  return <RulesPage {...await params} />;
}
