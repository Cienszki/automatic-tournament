// platform/auth: who is asking, and what they may do (ADR-06).
// Owns: `getActor` (the Firebase ID token verified with `jose` against Google's keys; no Firebase
// Admin SDK), the machine credential `opsActor`, the role-to-action table (`PERMISSIONS`, `can`) and
// `authorize`, which reads roles from organization_members, tournament_members and
// teams.captain_user_id. The Firebase Admin SDK may be imported here only to mint custom sign-in
// tokens (WP-38). Does not own: signing in on the client, or account data (features/accounts).
// Entry points: getActor, authorize, PERMISSIONS, Action, Scope.

import 'server-only';

export { ANONYMOUS, actorLabel, actorUserId, SYSTEM_ACTORS, type Actor, type SystemActorName } from './actor';
export { authorize, loadRoles, type Authorization } from './authorize';
export { bearerToken, getActor } from './get-actor';
export { MIN_LENGTH as OPS_SECRET_MIN_LENGTH, OPS_SECRET_ENV, opsActor, opsSecret, secretsMatch } from './ops-credential';
export {
  ACTIONS, can, isAction, PERMISSIONS, ROLES, scopeKindOf, type Action, type Role, type Scope, type ScopeKind,
} from './permissions';
export {
  createTokenVerifier, FIREBASE_JWKS_URL, firebaseProjectId, getTokenVerifier, type TokenVerifier, type VerifiedToken,
} from './token';
