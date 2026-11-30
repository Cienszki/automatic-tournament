// GET /api/platform/ops/probe?slug=<slug>: timed database reads, never cached, with the ops
// credential (src/platform/ops/probe.ts). 404 when PLATFORM_OPS_SECRET is not set.

import { databaseProbe } from '@/platform/ops';

export const dynamic = 'force-dynamic';

export const GET = (request: Request) => databaseProbe.handle(request);
