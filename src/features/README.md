# Features

One folder per product area (ADR-14 in `docs/overhaul/ARCHITECTURE.md`). A change to "stand-ins" should touch one folder. The rules below are checked by the lint (`eslint.config.mjs`, `scripts/tools/eslint/boundaries.mjs`); a rule broken here fails CI, and `scripts/tools/eslint/boundaries.test.ts` proves each rule fails on a deliberate violation.

## How a feature is laid out

```
src/features/<name>/
  index.ts          what other features may import. Starts with 3 to 6 lines: what the feature
                    owns, what it does not, and its main entry points.
  domain/           pure logic and its types: no database, Firebase, Next, React or server module.
                    Tested in milliseconds, without a database.
  queries.ts        reads (server only). Each takes the tournament id first, reads through
                    `scoped(db, tournamentId)`, and public ones are wrapped in `cachedQuery`.
  commands.ts       writes (server only), each made with `defineCommand`.
  jobs.ts or jobs/  job handlers (WP-14), safe to run twice.
  components/       React components. Server components by default; data comes in as props.
  testing/          builders and fixtures for this feature's tests.
```

A feature that has nothing for one of these leaves it out. A test sits next to the code it tests (`standings.ts`, `standings.test.ts`); a test that opens a database is named `*.db.test.ts`.

## What may import what

| From | May import | May not import |
|---|---|---|
| `src/app/` (routes) | features (their `index.ts`, `queries.ts`, `commands.ts`), `platform`, `ui` | the database (`drizzle-orm`, `@/platform/db`) |
| a feature | its own files; `platform`; `ui`; another feature **only through its `index.ts`** (`@/features/formats`, never `@/features/formats/domain/...`); old code in `src/lib` and `src/components` while it is still the reference | another feature's inner files; Firestore, Firebase Storage or Functions SDKs; the Firebase Admin SDK |
| a feature's `domain/` | other `domain/` code, plain libraries (`zod`), `@/platform/errors/app-errors`, types from `@/platform/db/schema/json` | the database, Firebase, Next, React, the server kernel (`platform/cache`, `http`, `auth`, `tenancy`, `files`, `ops`) |
| `src/platform/` (the kernel) | other `platform` modules, plain libraries | any feature, and old code (`src/lib`, `src/components`, `src/server`, `src/hooks`, `src/context`, `src/app`) |

Only `src/platform/db` imports a database driver (`postgres`, the drizzle adapters, PGlite) and builds a client, with `poolOptions` (`src/platform/db/pool-options.ts`). Only platform code, a feature's `queries.ts`, `commands.ts` and jobs, and tests import `drizzle-orm` or `@/platform/db`; anywhere may import a type from them. The Firebase Admin SDK is imported only in `platform/auth` (custom sign-in tokens) and `platform/files` (upload addresses).

## Also checked in these folders

- At most 400 lines per file and 80 lines per function (tests may have longer `describe` blocks). Aim for 300 and 60 (`docs/overhaul/CONVENTIONS.md` section 2).
- No `any`: use `unknown` and narrow it.
- No `console`: log through `platform/log` (`log.info('area.event', { tournamentId })`).
- No `'use server'`: every write is a command (ADR-07).
- Errors are thrown as `NotFound`, `Forbidden`, `Invalid`, `Conflict` or `Unauthenticated` from `@/platform/errors`: a code and parameters, never a sentence (`docs/overhaul/CONVENTIONS.md` sections 7 and 14).

## A command and a query

```ts
// src/features/teams/commands.ts
export const renameTeam = defineCommand({
  name: 'team.rename',
  action: 'team.editRoster',                     // src/platform/auth/permissions.ts
  input: z.object({ tournamentId: z.string(), teamId: z.string(), name: z.string().min(1).max(40) }),
  scope: (input) => ({ kind: 'team', tournamentId: input.tournamentId, teamId: input.teamId }),
  async handler({ tx, input }) {
    await scoped(tx, input.tournamentId).update(teams, { name: input.name }, eq(teams.id, input.teamId));
    return {
      result: { ok: true },
      audit: { targetKind: 'team', targetId: input.teamId, data: { name: input.name } },
      invalidate: tagsForChange(input.tournamentId, 'teams'),   // src/platform/cache/changes.ts
    };
  },
});

// src/app/api/v1/teams/rename/route.ts
export const POST = (request: Request) => renameTeam.handle(request);
```

`defineCommand` authenticates the caller, parses the input, checks the permission inside the transaction before any write, writes the audit row and the jobs in the same transaction, and invalidates the tags only after the commit. A command never picks cache tags itself: it names the kind of change and `tagsForChange` knows what that makes stale (a change of status, format, stages or theme invalidates the whole tournament).

A public read is a `cachedQuery` in `queries.ts`; a route that serves it is one `defineQueryRoute` (`src/platform/http/define-query-route.ts`).
