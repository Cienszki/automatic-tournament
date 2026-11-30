// Who is making a request (ADR-06). A signed-in person is a `user` with their Firebase user id; a
// machine with a platform credential is a `system` actor with a name; everyone else is `anonymous`.
// What an actor may do is never stored on the actor: `authorize` reads it from the membership rows.

export type Actor =
  | { kind: 'user'; userId: string }
  | { kind: 'system'; name: SystemActorName }
  | { kind: 'anonymous' };

/** Machine callers. `ops`: the measuring scripts and operators' tools (platform/ops). */
export const SYSTEM_ACTORS = ['ops'] as const;
export type SystemActorName = (typeof SYSTEM_ACTORS)[number];

export const ANONYMOUS: Actor = { kind: 'anonymous' };

/** The user id an audit row records for an actor; null for machines and anonymous callers. */
export function actorUserId(actor: Actor): string | null {
  return actor.kind === 'user' ? actor.userId : null;
}

/** How an audit row's data names the actor: `user`, or `system:<name>`. */
export function actorLabel(actor: Actor): string {
  return actor.kind === 'system' ? `system:${actor.name}` : actor.kind;
}
