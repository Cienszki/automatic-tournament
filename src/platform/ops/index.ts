// platform/ops: what operators and the measuring scripts call with the machine credential
// (PLATFORM_OPS_SECRET, platform/auth): invalidating a tournament's cache (a command, audited) and
// the database probe (a query). Without the secret both answer 404. Does not own: the permission
// of the `ops` actor (platform/auth/permissions.ts) or the change-to-tag mapping (platform/cache).

import 'server-only';

export { invalidateInput, invalidateTournamentCache, type InvalidationResult } from './invalidate-tournament';
export { databaseProbe, probeDatabase, type ProbeResult } from './probe';
