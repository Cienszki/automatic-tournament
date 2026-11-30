// `defineQueryRoute`: a GET route handler around one read (ADR-07, CONVENTIONS.md section 5). It
// parses the query string with a zod schema, checks access, runs the query and answers JSON. Errors
// are answered as defineCommand answers them: a code and parameters, never text.
//
// Two kinds of access:
//   - `public`: anyone, no credential read. With `cdn`, the answer is compressed and a CDN may keep
//     it (publicJson); the query is then usually a `cachedQuery`. Never for data that depends on
//     who asks (ADR-12).
//   - `restricted`: authenticate, then `authorize(actor, action, scope)` before the query runs. The
//     answer is never stored by a cache.
//
//   const statsDataset = defineQueryRoute({
//     name: 'stats.dataset',
//     input: z.object({ tournamentId: z.string().regex(ID) }),
//     access: { kind: 'public', cdn: { sMaxAge: 300, staleWhileRevalidate: 600 } },
//     async query({ input }) {
//       const dataset = await getCachedDataset(input.tournamentId);
//       if (!dataset) throw new NotFound('tournament', { id: input.tournamentId });
//       return dataset;
//     },
//   });
//   export const GET = (request: Request) => statsDataset.handle(request);

import type { z } from 'zod';
import { authorize, getActor, type Action, type Actor, type Scope } from '@/platform/auth';
import { getDb, type Db } from '@/platform/db';
import { Unauthenticated } from '@/platform/errors/app-errors';
import { publicJson, type CdnCache } from './public-json';
import { errorJson, parseInput, privateJson, searchParamsInput } from './respond';

export type QueryAccess<I> =
  | { kind: 'public'; cdn?: CdnCache }
  | {
    kind: 'restricted';
    action: Action;
    scope: (input: I, db: Db) => Scope | Promise<Scope>;
    /** Who is calling. Default: the Firebase ID token (`getActor`). */
    authenticate?: (request: Request) => Promise<Actor>;
  };

export interface QueryContext<I> {
  input: I;
  /** Anonymous for a public route. */
  actor: Actor;
  /** For a query that takes the database handle; a cached query opens its own. */
  db: Db;
}

export interface QueryRouteDefinition<S extends z.ZodTypeAny, R> {
  name: string;
  input: S;
  access: QueryAccess<z.infer<S>>;
  /** The read. Throw `NotFound` for nothing to show. */
  query: (context: QueryContext<z.infer<S>>) => Promise<R>;
}

export interface QueryDeps {
  db: Db | undefined;
  authenticate: ((request: Request) => Promise<Actor>) | undefined;
}

export interface QueryRoute<S extends z.ZodTypeAny, R> {
  readonly definition: QueryRouteDefinition<S, R>;
  /** Runs the read for an actor already known. Throws the typed errors. */
  execute(actor: Actor, rawInput: unknown, deps?: Partial<QueryDeps>): Promise<R>;
  /** The route handler. */
  handle(request: Request, deps?: Partial<QueryDeps>): Promise<Response>;
}

export function defineQueryRoute<S extends z.ZodTypeAny, R>(definition: QueryRouteDefinition<S, R>): QueryRoute<S, R> {
  const { access } = definition;

  async function run(actor: Actor, rawInput: unknown, deps: Partial<QueryDeps>): Promise<R> {
    // A restricted read needs a role: an anonymous caller is refused before the database is touched.
    if (access.kind === 'restricted' && actor.kind === 'anonymous') throw new Unauthenticated('missing');
    const input = parseInput(definition.input, rawInput);
    const db = deps.db ?? getDb();
    if (access.kind === 'restricted') await authorize(actor, access.action, await access.scope(input, db), db);
    return definition.query({ input, actor, db });
  }

  async function authenticate(request: Request, deps: Partial<QueryDeps>): Promise<Actor> {
    if (access.kind === 'public') return { kind: 'anonymous' };
    return (deps.authenticate ?? access.authenticate ?? ((r: Request) => getActor(r)))(request);
  }

  return {
    definition,
    execute: (actor, rawInput, deps = {}) => run(actor, rawInput, deps),
    async handle(request, deps = {}) {
      try {
        const actor = await authenticate(request, deps);
        const result = await run(actor, searchParamsInput(request), deps);
        if (access.kind === 'public' && access.cdn) return publicJson(request, result, access.cdn);
        return privateJson(result);
      } catch (error) {
        return errorJson(error, { query: definition.name });
      }
    },
  };
}
