// platform/http: route handlers of the new platform.
// Owns: `defineCommand` (every write: parse, authenticate, authorize, one transaction with the
// audit row and the jobs, then cache invalidation), `defineQueryRoute` (a GET around one read,
// public or restricted), the error answers (a code and parameters, never text) and `publicJson`
// (an answer a CDN may keep), and how often something may be asked (`checkRateLimit`, `countMadeUp`).
// Does not own: the permission table (platform/auth), the cache (platform/cache) or the reads and writes themselves (each feature's queries.ts and commands.ts).

import 'server-only';

export {
  defineCommand, type AuditEntry, type Command, type CommandContext, type CommandDefinition, type CommandDeps,
  type CommandOutcome, type JobRequest,
} from './define-command';
export {
  defineQueryRoute, type QueryAccess, type QueryContext, type QueryDeps, type QueryRoute, type QueryRouteDefinition,
} from './define-query-route';
export { errorJson, MAX_BODY_BYTES, parseInput, privateJson, readJsonBody, searchParamsInput } from './respond';
export { VERSIONED, publicJson, type CdnCache } from './public-json';
export { checkRateLimit, takeFromAll, userKey, type Allowance, type RateLimit, type RateLimitSubject } from './rate-limit';
export { callerOf } from './caller';
export { LIMITS } from './limits';
export { clientAddress } from './client-address';
export { countMadeUp } from './made-up';
