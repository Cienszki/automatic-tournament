// platform/tenancy: which tournament a request is for (ADR-05, ADR-08).
// Owns: the slug lookup (`getTournamentBySlug`, `resolveTournamentSlug`), the lookup by an
// organizer's own hostname (`getTournamentByHost`), both cached and public-only (a draft is null as
// soon as `tags.tournament(id)` is invalidated), and the uncached
// lookups commands use (`findTournamentBySlug` includes drafts). `getTournamentIdBySlug` is the cached
// slug-to-id step alone, for a reader that checks the status on the row it reads next. Does not own: what a tournament
// page shows (features/tournaments) or domain verification (WP-31).

import 'server-only';

export { createTenancy, getTournamentByHost, getTournamentBySlug, getTournamentIdBySlug, resolveTournamentSlug } from './cached';
export {
  findPublicTournamentId, findTournamentBySlug, findTournamentIdByHost, findTournamentIdBySlug, normalizeHostname,
  readTournamentState, type TournamentRef, type TournamentState,
} from './lookups';
