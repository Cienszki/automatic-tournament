// The answer of an old address that names one place whatever the tournament: `/rankings`, the statistics
// that are gone. Route handlers and not pages: see `(tables)/old-addresses.ts`.

import type { Place } from '@/features/site';
import { moved } from './(tables)/old-addresses';

export const movedTo = (place: Place) => async (request: Request, { params }: { params: Promise<{ tournamentSlug: string }> }): Promise<Response> =>
  moved(request, (await params).tournamentSlug, async () => place);
