// `defineCommand`: every write of the platform (ADR-07, CONVENTIONS.md section 6). It always does
// the same steps, in this order:
//   1. authenticate the caller (the Firebase ID token, or the definition's own `authenticate`);
//   2. parse the input with the definition's zod schema (`Invalid` with field and reason);
//   3. open one transaction; resolve the scope from the input; `authorize` before any write;
//   4. run the handler, which does the domain work through `scoped(tx, tournamentId)`;
//   5. write the audit row, and insert the jobs, in that same transaction;
//   6. commit; only then invalidate the cache tags the handler returned.
// Anything thrown before the commit rolls back everything, the audit row and the jobs included.
// Errors become JSON with a stable code and parameters, never text (decision 18).
//
//   export const renameTeam = defineCommand({
//     name: 'team.rename',
//     action: 'team.editRoster',
//     input: z.object({ tournamentId: z.string(), teamId: z.string(), name: z.string().min(1).max(40) }),
//     scope: (input) => ({ kind: 'team', tournamentId: input.tournamentId, teamId: input.teamId }),
//     async handler({ tx, input }) {
//       await scoped(tx, input.tournamentId).update(teams, { name: input.name }, eq(teams.id, input.teamId));
//       return {
//         result: { ok: true },
//         audit: { targetKind: 'team', targetId: input.teamId, data: { name: input.name } },
//         invalidate: tagsForChange(input.tournamentId, 'teams'),
//       };
//     },
//   });
//   // src/app/api/v1/.../route.ts
//   export const POST = (request: Request) => renameTeam.handle(request);

import type { z } from 'zod';
import { actorLabel, actorUserId, type Actor } from '@/platform/auth/actor';
import { authorize, type Authorization } from '@/platform/auth/authorize';
import { getActor } from '@/platform/auth/get-actor';
import type { Action, Scope } from '@/platform/auth/permissions';
import { invalidate as invalidateTags } from '@/platform/cache/invalidate';
import { auditLog, getDb, jobs, type Db } from '@/platform/db';
import type { JsonObject } from '@/platform/db/schema/json/common';
import { log } from '@/platform/log';
import { errorJson, parseInput, privateJson, readJsonBody } from './respond';

/** A job for the queue (ADR-09), inserted in the command's transaction so it exists only if the change does. */
export interface JobRequest {
  type: string;
  /** Defaults to the scope's tournament. */
  tournamentId?: string | null;
  payload?: JsonObject;
  runAt?: Date;
  /** A waiting job with the same key is not added twice. */
  dedupeKey?: string;
  maxAttempts?: number;
}

/** What the audit row says about the target: data, never a sentence (CONVENTIONS.md section 13). */
export interface AuditEntry {
  targetKind: string;
  targetId: string | null;
  /** Parameters of the change: ids, codes, old and new values. No personal data, no tokens. */
  data?: JsonObject;
  /** A reason the actor gave, as typed (a manual tie decision, a ban). */
  reason?: string;
}

export interface CommandOutcome<R> {
  /** Sent to the caller as JSON. */
  result: R;
  audit: AuditEntry;
  /** Cache tags to invalidate after the commit: from `tagsForChange`, never spelled here. */
  invalidate?: readonly string[];
  jobs?: readonly JobRequest[];
}

export interface CommandContext<I> {
  /** The transaction: every read and write of the handler goes through it. */
  tx: Db;
  input: I;
  actor: Actor;
  scope: Scope;
  authorization: Authorization;
}

export interface CommandDefinition<S extends z.ZodTypeAny, R> {
  /** Recorded in the audit row's `action` and in logs, e.g. `team.rename`. */
  name: string;
  /** The permission it needs (platform/auth/permissions.ts). */
  action: Action;
  input: S;
  /** The scope the action is checked in. May read (through `tx`) to find it, e.g. a slug's tournament. */
  scope: (input: z.infer<S>, tx: Db) => Scope | Promise<Scope>;
  handler: (context: CommandContext<z.infer<S>>) => Promise<CommandOutcome<R>>;
  /** Who is calling. Default: the Firebase ID token (`getActor`). */
  authenticate?: (request: Request) => Promise<Actor>;
}

export interface CommandDeps {
  /** Default: the app's database (`getDb()`), opened only once the caller is authenticated. */
  db: Db | undefined;
  invalidate: (tags: readonly string[]) => void;
  authenticate: (request: Request) => Promise<Actor>;
}

export interface Command<S extends z.ZodTypeAny, R> {
  readonly definition: CommandDefinition<S, R>;
  /** Runs the command for an actor already known (jobs, tests). Throws the typed errors. */
  execute(actor: Actor, rawInput: unknown, deps?: Partial<CommandDeps>): Promise<R>;
  /** The route handler: request in, JSON out. */
  handle(request: Request, deps?: Partial<CommandDeps>): Promise<Response>;
}

function jobRow(job: JobRequest, authorization: Authorization) {
  return {
    type: job.type,
    tournamentId: job.tournamentId === undefined ? authorization.tournamentId : job.tournamentId,
    payload: job.payload ?? {},
    ...(job.runAt ? { runAt: job.runAt } : {}),
    ...(job.dedupeKey ? { dedupeKey: job.dedupeKey } : {}),
    ...(job.maxAttempts ? { maxAttempts: job.maxAttempts } : {}),
  };
}

export function defineCommand<S extends z.ZodTypeAny, R>(definition: CommandDefinition<S, R>): Command<S, R> {
  const depsWith = (given: Partial<CommandDeps> = {}): CommandDeps => ({
    db: given.db,
    invalidate: given.invalidate ?? invalidateTags,
    authenticate: given.authenticate ?? definition.authenticate ?? ((request) => getActor(request)),
  });

  async function run(actor: Actor, rawInput: unknown, deps: CommandDeps): Promise<R> {
    const input = parseInput(definition.input, rawInput);
    const start = performance.now();
    const db = deps.db ?? getDb();
    const { outcome, authorization } = await db.transaction(async (tx) => {
      const scope = await definition.scope(input, tx);
      const authorization = await authorize(actor, definition.action, scope, tx);
      const outcome = await definition.handler({ tx, input, actor, scope, authorization });
      await tx.insert(auditLog).values({
        actorUserId: actorUserId(actor),
        tournamentId: authorization.tournamentId,
        organizationId: authorization.organizationId,
        action: definition.name,
        targetKind: outcome.audit.targetKind,
        targetId: outcome.audit.targetId,
        reason: outcome.audit.reason ?? null,
        data: { actor: actorLabel(actor), ...outcome.audit.data },
      });
      // A waiting job with the same dedupe key already exists: nothing to add (jobs_waiting_dedupe_unique).
      if (outcome.jobs?.length) await tx.insert(jobs).values(outcome.jobs.map((job) => jobRow(job, authorization))).onConflictDoNothing();
      return { outcome, authorization };
    });
    if (outcome.invalidate?.length) deps.invalidate(outcome.invalidate);
    log.info('command.done', {
      command: definition.name, tournamentId: authorization.tournamentId, actor: actorLabel(actor),
      ms: Math.round(performance.now() - start),
    });
    return outcome.result;
  }

  return {
    definition,
    execute: (actor, rawInput, deps) => run(actor, rawInput, depsWith(deps)),
    async handle(request, given) {
      try {
        const deps = depsWith(given);
        const actor = await deps.authenticate(request);
        return privateJson(await run(actor, await readJsonBody(request), deps));
      } catch (error) {
        return errorJson(error, { command: definition.name });
      }
    },
  };
}
