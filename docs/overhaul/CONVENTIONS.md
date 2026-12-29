# Code conventions

Written in S1 (2026-11-13) by Fable, and revised the same day for the new database (ADR-04). Section 13 (how matches, teams and players are named for people) was added in S9 on 2026-11-26. These rules apply to all new code from now on. Old code in `src/lib` and `src/components` is not brought in line; it is replaced, and deleted by the work package that replaces it. The reasons for the structure are in `ARCHITECTURE.md` (ADR-14 for modules, ADR-07 for writes, ADR-02 for reads).

The test for every rule: a new developer, or an AI agent with no memory of this project, opens one file and can tell what it does, what it may depend on, and how to check that a change works.

## 1. Where code goes

```
src/app/                  routes only
src/features/<name>/      one product area
  domain/                 pure logic and its types
  queries.ts              reads (server only)
  commands.ts             writes (server only)
  components/             React components
  index.ts                the feature's public surface
src/platform/             shared server machinery (db, auth, cache, jobs, log)
src/ui/                   design-system components
contract/                 schemas shared with the bot
bot-worker/src/           the bot
```

- New code never goes into `src/lib/`, `src/components/` or `src/server/`. Those folders only shrink.
- A file in `src/app/` is thin. A page loads data through queries and renders a feature's component. A route handler is one `defineCommand` or one query call.
- A feature imports another feature only from its `index.ts`, or its components from the entry kept apart for React (`frame.ts`, `view.ts`). If two features need the same thing, it belongs in `platform/` (machinery) or in the feature that owns the data.
- `domain/` imports no database client, Firebase, Next or React. This is what makes it testable in milliseconds.

Bad, today: `src/app/[tournamentSlug]/teams/page.tsx` is a client component that calls `getDocs(collection(db, 'tournaments', id, 'teams'))` in an effect.

Good, target:

```tsx
// src/app/[tournamentSlug]/teams/page.tsx
export default async function TeamsPage({ params }: Props) {
  const tournament = await getTournamentBySlug((await params).tournamentSlug);
  const teams = await getTeams(tournament.id);
  return <TeamsView tournament={tournament} teams={teams} />;
}
```

## 2. File and function size

- A file is at most 300 lines. Above 400 the lint fails for code under `src/features`, `src/platform` and `bot-worker/src`.
- A function is at most 60 lines. A React component renders one thing; when it needs a second `useEffect` for a second concern, split it.
- One exported concept per file. `pdl-admin-actions.ts` (2,200 lines, 25 exports) is the pattern to avoid: read helpers, import, save, delete, forfeit and standings in one file.
- Do not keep copies. No `-old`, `-new`, `-backup` files (`PlayoffBracketDisplay-old.tsx`). Git keeps history.
- Delete code that nothing reaches in the same change that orphans it.

Why sizes matter here: an AI agent reads whole files. A 3,000-line tab costs it most of its working memory before it changes one line, and it will miss the second place where the same rule lives.

## 3. Names

- Files: `kebab-case.ts` for modules and hooks (`use-division-table.ts`), `PascalCase.tsx` for components.
- Name things for what they are in the product, not for the first tournament that used them. No `PDL`, `letnia` or `wiosenna` in a name. `savePDLGameResultsAdmin` becomes `recordGame`.
- No `-admin`, `-server`, `-simple`, `-unified`, `-fixed`, `-enhanced` suffixes. Where code runs is given by its folder (`commands.ts` is server code).
- Queries start with `get` or `list`. Commands are verbs in the product's language: `recordGame`, `forfeitMatch`, `approveStandin`, `publishTournament`.
- Use the product's words consistently: tournament, organization, team, captain, match (a series), game (one Dota game), performance (one player in one game), stand-in, lobby session.
- Steam ids: the type name says which one (`SteamId32`, `SteamId64`). Convert only through `steam-id-utils`. The literal `76561197960265728` appears nowhere else; today it appears 34 times.
- URLs are English. UI copy is Polish, through the message files.

## 4. Types

- No `any` in new code (lint error under the new folders). Use `unknown` and narrow it.
- Data that crosses a boundary is parsed by a schema (zod): request bodies, JSON columns read from the database, OpenDota and Steam responses, everything in `contract/`. Inside the boundary, code trusts the type. Typed columns need no parsing: their types come from the table definition.
- Each feature's `domain/` owns its types. `src/lib/definitions.ts` (685 lines, 131 importers) is split up as features move; nothing new is added to it.
- A table and its TypeScript type come from one definition in `src/platform/db/schema/`. A JSON column names its zod schema next to it:

```ts
// src/platform/db/schema/matches.ts (shortened)
export const games = app.table('games', {
  tournamentId: tournamentIdColumn().references(() => tournaments.id, { onDelete: 'cascade' }),
  id: text('id').notNull(),
  matchId: text('match_id').notNull(),
  number: smallint('number').notNull(),
  dotaMatchId: bigint('dota_match_id', { mode: 'number' }), // 10 digits: safe as a JS number
  radiantWin: boolean('radiant_win'),
  durationSeconds: integer('duration_seconds'),
  picksBans: jsonb('picks_bans').$type<z.infer<typeof picksBansSchema>>().notNull().default([]),
}, (t) => [
  primaryKey({ columns: [t.tournamentId, t.id] }),
  foreignKey({ name: 'games_match_fk', columns: [t.tournamentId, t.matchId], foreignColumns: [matches.tournamentId, matches.id] }).onDelete('cascade'),
  uniqueIndex('games_dota_match_unique').on(t.tournamentId, t.dotaMatchId),
]).enableRLS();
export type Game = typeof games.$inferSelect;
```

- Column and table names are `snake_case` in SQL and `camelCase` in TypeScript. Ids are text. Times are `timestamptz` and are never stored as local time or as strings.

## 5. Reading data

- Server code reads through a query function in a feature's `queries.ts`. Nothing else touches the database.
- Every query takes a `tournamentId` first and reads through `scoped(db, tournamentId)`, which adds the tournament filter to every table it hands out. There is no "current tournament" on the server and no `null` tournament. A statement on a tournament table without the filter is a review failure, and the scoped helper makes it hard to write.
- A query that a public page uses is wrapped in `cachedQuery` with tags from `platform/cache/tags.ts`. Tags are never written as strings at the call site.
- No statement inside a loop. Fetch with a join or one `IN (...)` statement. Every public query has a test with a statement ceiling that does not grow with the data. (Today `rules/page.tsx` reads paragraphs once per section, and `getAllTeams` reads players once per team.)
- Select the columns the page needs, not the whole row, when a row carries large JSON.
- No statement across tournaments outside platform jobs, and those have a `WHERE` on due work and a `LIMIT`.
- Derived numbers (standings, totals, rankings) are computed by `domain/` functions from rows. Do not re-derive them in SQL in a second place, and do not store them.
- No file imports `firebase/firestore`. The browser never talks to the database.

```ts
// src/features/teams/queries.ts
export const getTeams = cachedQuery(
  async (tournamentId: TournamentId): Promise<TeamSummary[]> => {
    const t = scoped(db, tournamentId);
    const rows = await t.select({ id: teams.id, name: teams.name, logoUrl: teams.logoUrl, groupId: groupTeams.groupId })
      .from(teams)
      .leftJoin(groupTeams, and(t.own(groupTeams), eq(groupTeams.teamId, teams.id)))
      .orderBy(teams.name);
    return rows.map(toTeamSummary);
  },
  { tags: (tournamentId) => [tags.teams(tournamentId)] },
);
```

## 6. Writing data

- Every write is a command made with `defineCommand`. No component, page or query writes. No `'use server'`.
- A command states its input schema, the action it needs and its scope. The helper authenticates, authorizes, runs the handler, writes the audit entry and maps errors to responses. The handler does the domain work and returns the tags to invalidate and the jobs to enqueue.
- A command never trusts an id from the client to belong to the tournament in the URL. It loads the row through `scoped(tx, tournamentId)`, so an id from another tournament is simply not found.
- Business rules live in `domain/` as pure functions that the command calls. The command itself is short.
- The handler runs inside one transaction that the helper opens; the audit row is written in the same transaction. Calls to other services (Discord, OpenDota, Steam) never happen inside it: enqueue a job.
- A schema change is a migration generated by `drizzle-kit` from the table definitions and checked in. Until production data exists (go-live step one), migrations may reshape freely. After that they are additive, and a column is removed only in a later release than the code that stopped using it.
- Let the database enforce what it can: `NOT NULL`, unique keys, foreign keys, check constraints. A rule the database enforces needs no code to defend it.

```ts
// src/features/teams/commands.ts
export const approveStandin = defineCommand({
  input: z.object({ requestId: z.string() }),
  action: 'standin.decide',
  scope: 'match-opponent-captain',
  async handler({ tournamentId, input, actor }) {
    const request = await loadStandinRequest(tournamentId, input.requestId);
    const decision = decideStandin(request, actor);        // pure, in domain/
    await saveStandinDecision(tournamentId, request, decision);
    return { invalidate: [tags.matches(tournamentId)], jobs: [lobbyUpdate(request.matchId)] };
  },
});
```

Compare with today's `approveStandinRequest(tournamentId, requestId)` in `src/lib/standin-actions.ts`: a server action that uses the Admin SDK and never checks who is calling.

The bot follows the same idea on its side: it reads and writes only through its `Store` interface, on the tables of the `bot` schema, with shapes from `contract/`.

## 7. Errors

- Throw typed errors from domain and command code: `NotFound`, `Forbidden`, `Invalid` (with a field and a reason), `Conflict`. The command helper turns them into HTTP responses with a stable `code`.
- Do not return `{ success: false, message }` objects and do not catch an error only to log it. Either handle it or let it reach the helper, which reports it.
- User-facing messages are Polish and come from the message files, keyed by the error `code`. Server messages and logs are English.
- Client components show failures through the one toast helper. No `alert()`, no `window.location.reload()` after a save.
- Log through `platform/log`: `log.info('results.game_recorded', { tournamentId, matchId, gameId })`. No `console.log` in new code. Never log tokens, passwords or full user records.
- A job handler must be safe to run twice, and says in a comment what makes it so.

## 8. React

- Server components by default. Add `"use client"` only to a component that uses state, effects or browser APIs, and keep it as low in the tree as possible.
- A client component receives its data as props. It does not fetch on mount, with two exceptions: per-user data loaded after the page is shown, and live updates.
- No hard-coded colours that a theme should control; use the theme's CSS variables. No branching on a slug.
- Links inside a tournament use the link helper (`tournamentHref(tournament, '/teams')`), never a hand-built `/${slug}/...` string, so the same component works on an organizer's own domain.
- Styling is Tailwind classes. Inline `style` is for values computed at run time only.
- Text comes from `messages/pl.json` through `next-intl`. Counts use `@/lib/plural`. Dates are formatted by one helper that takes the tournament's time zone.
- Follow the owner's product rules in `BRIEF.md` (no box inside a box, show each fact once, no explanatory text).

## 9. Comments

- A comment says why, or states a constraint the code cannot show. It does not narrate what the next line does, and it does not record history ("MAJOR increase from 3.0" belongs in the commit message).
- Each `index.ts` of a feature starts with three to six lines: what the feature owns, what it does not, and its main entry points. This is the first thing an agent reads.
- A known trap gets a comment at the place where it bites, with the fact and the consequence. Example worth keeping from the bot: SetDetails replaces the whole lobby configuration, so every call must send all options.
- No commented-out code. No TODO without an owner and a work-package number.

## 10. Tests

Levels, tools and goals are in `TEST_STRATEGY.md`. The rules for everyday work:

- A test file sits next to the code it tests: `standings.ts` and `standings.test.ts`. Tests in the old `src/__tests__/` folder move with the code they cover or are deleted with it.
- Every function in `domain/` has tests. A bug fix starts with a test that fails.
- Every command has a database test (PGlite, through `platform/db/testing`) for: the allowed role succeeds, every other role is refused, bad input is refused, an id from another tournament is not found, and the rows written are right.
- Tests use fixture builders (`aTournament()`, `aMatch({ format: 'bo3' })`) and fixed clocks and random seeds. No test reads production or the network.
- Test names state behaviour: `it('counts a forfeited series as 2:0 for the opponent')`.
- A test that fails now and then is fixed or deleted the same day. It is never retried until green.

## 11. Changes and commits

- One work package, one branch `wp/NN-short-name`, merged with `--no-ff`.
- Commits are small and say what and why: `fix(results): full-series forfeit now updates standings`.
- A change is done when typecheck, lint, tests and build pass in CI, and the work package's acceptance criteria are checked one by one in the pull request text.
- No deploy from a working copy. No build with production credentials. A build opens no database connection.
- Do not leave work uncommitted at the end of a session.

## 12. What the lint enforces

So that these rules do not depend on memory, the ESLint config (set up in WP-07) fails on:

| Rule | Scope |
|---|---|
| File over 400 lines, function over 80 lines | `src/features`, `src/platform`, `bot-worker/src` |
| `any` | same |
| Import of `firebase/firestore`, `firebase/storage`, `firebase/functions` | new folders at once; all of `src` after WP-19 |
| Import of the database client outside `platform/db`, `queries.ts`, `commands.ts`, jobs | all of `src` |
| Import of `firebase-admin` outside `platform/auth` and `platform/files` | new folders |
| `'use server'` | new folders at once; all of `src` after WP-19 |
| A feature importing another feature's inner files; `domain/` importing the database client, Firebase, Next or React; `platform` importing a feature | `src/features`, `src/platform` |
| New files under `src/lib`, `src/components`, `src/server` | checked in CI by a file-count ratchet |
| `console.log` | new folders |

The ratchet: CI stores the current count of `any`, of lint warnings, of `"use client"` files and of lines in the old folders, and fails when a count goes up.

## 13. Naming matches, teams and players for people

Added in S9 (2026-11-26) from the owner's answer to `STATUS.md` question 42. Ids are random strings (`HVwwRd87bSFsCzkph25p`), and they stay: every old link and the import depend on them. An id alone tells a reader nothing, so anything a person reads names the thing in words.

- **Where it applies:** reports (import, mirror, comparison, review kits), findings and warnings printed by tools, audit sentences, decision rows, Discord and inbox messages, error reports, commit and pull-request text, and an agent's messages to the owner.
- **A match** is named by tournament, stage and round or group (and the bracket code where there is one, `U1C`), the two teams, the date (Polish time), and the score: "Wiosenna, Grupa B, 24 czerwca 2026, Chrupek zamknij się – Adaś, ile za tę Robotę? 1:1". In English text the same parts in the same order: "Wiosenna, Grupa B, 24 June 2026, Chrupek zamknij się vs Adaś, ile za tę Robotę?, 1:1".
- **A game** is its match plus the game number and the Dota match id: "..., game 3 (8910469903)".
- **A team** is its name and its tournament: "Kotwica Gaming (PDL S1)".
- **A player** is the nickname, the team and tournament where it matters, and the Steam id in one form, named: "Kildren, stand-in for Kotwica Gaming (PDL S1), Steam 76561198273949482".
- **The id comes after the words, in brackets,** when a reader may need to look the row up: "... 1:1 (match HVwwRd87…)". Never the id alone, and never a bare id in a sentence the owner or an organizer reads.
- **In code,** one helper builds each label from rows (`describeMatch`, `describeGame`, `describeTeam`, `describePlayer` in the feature that owns the rows), so every tool prints the same words. A finding or log line that names a match uses it.
- **For players and organizers** the site says only "team A – team B" with the date; nothing else is needed (owner, 2026-11-23). There is no visible match number. A super admin finds a match with the support lookup (WP-46) or `docs/support/queries.sql`, and an organizer asking for help sends the match page's link ("Kopiuj link").

## 14. Text in six languages and three writing systems

Owner, decision 18 of 2026-11-26: Polish, English, Russian, Ukrainian, Spanish and Chinese (simplified) at the public launch. Polish first while building, but no code may assume it.

- **No text in code.** Every word a person reads comes from `messages/*.json` by key (WP-29). Commands, errors, notifications and job results carry a code and parameters; the page or the message sender turns them into words in the reader's language. Data and logs stay in English.
- **No sentences glued together.** Use ICU messages with plurals and selects; Russian and Ukrainian have three plural forms.
- **Formatting through `src/platform/format/`.** Dates, times, numbers, lists and sorting use `Intl` with the locale. No `toLocaleString('pl-PL')` and no hand-written date patterns.
- **Layouts that survive any language.** No fixed width around text; allow about 40% longer text than Polish; truncate only with a tooltip or a full value nearby. Never carry meaning by `text-transform: uppercase` or letter spacing; Chinese has no case and needs no letter spacing. Lines must break without spaces (Chinese). Line height fits Chinese characters.
- **Fonts by writing system.** Use the theme's font stack, which always ends in a fallback for Cyrillic and the platform's Chinese stack (`ORGANIZER_UX.md` 6.3). Never set a single font family without fallbacks.
- **Names people type** (teams, players, tournaments, themes) may be in any script: never transliterate them for display, test components with Cyrillic and Chinese names, and build slugs from a transliteration only when the name has no Latin form.
- **Test it.** A component that shows text is in the visual suite with the long pseudo-locale and the Chinese one (WP-29, WP-27).
