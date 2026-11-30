// POST /api/platform/ops/invalidate: a tournament's cache, invalidated with the ops credential
// (src/platform/ops/invalidate-tournament.ts). 404 when PLATFORM_OPS_SECRET is not set.

import { invalidateTournamentCache } from '@/platform/ops';

export const dynamic = 'force-dynamic';

export const POST = (request: Request) => invalidateTournamentCache.handle(request);
