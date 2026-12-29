// Where a match is on the site. The one way every page (a team, a bracket, Start, the search) links
// to a match: its slug, or its id for a row that has none.

import type { Place } from '@/features/site';

export const matchPlace = (match: { id: string; slug: string | null }): Place => ({ kind: 'match', id: match.slug ?? match.id });
