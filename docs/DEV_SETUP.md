# Development setup: local, staging and production

There are three places the site runs. **Local** is your machine, with a database in a folder and made-up tournaments; it needs no account and no secret. **Staging** is a private copy on real hosting, with its own database and Firebase project, where a branch is tried before visitors see it. **Production** is what visitors use. Today that is still the old site; the new platform takes over one tournament at a time (`docs/overhaul/ARCHITECTURE.md`, ADR-15).

| | Local | Staging | Production (old site, today) | Production (new platform, later) |
|---|---|---|---|---|
| Database | PGlite in `.local/pglite`, seeded | Supabase project `dota2inhouse-staging` | Firestore | Supabase project `dota2inhouse` |
| Web app | `npm run dev:local` on port 3100 | Vercel preview of each `wp/*` branch | Firebase Hosting, deployed by hand | Vercel, deployed from `overhaul` |
| Sign-in, files | placeholder Firebase project (sign-in off) | Firebase project `dota2inhouse-staging-6e3ef` | Firebase project `tournament-tracker-f35tb` | same as the old site |
| Secrets | none | `.env.staging.local`, GitHub secrets, Vercel preview variables | Firebase and Railway settings | Vercel production variables |
| Who changes it | anyone | CI after an approval; the owner | the owner only | CI after an approval; the owner |

Everything below is run from a terminal in the repository folder (or an overhaul worktree). Node 22 and git are needed.

## Local

```bash
npm ci                      # once, and after package-lock.json changes
npm run db:seed             # creates .local/pglite, migrates it, writes four tournaments
npm run dev:local           # http://localhost:3100
```

`db:seed` writes one tournament per format: `/seed-liga` (league with divisions, mid-season), `/seed-grupy` (group stage with playoffs, in the playoffs), `/seed-swiss` (Swiss, finished), `/seed-lan` (LAN qualifier, mid-season) and `/seed-mmr` (MMR-limited groups that captains schedule within a week, the shape of Wiosenna, on a match day), and `/seed-liga-poprzednia`, the previous edition of the league. It also writes the facts the page rows need, and its summary says where each went: a proposed new time (`reschedule`), an undated match with a deadline (`undated`), stand-ins requested and approved for one game (`standin`), `tiebreak`, `showmatch`, `rematch` (with the match it replays), `walkover`, `casters`, draft `penalties`, `signups-full`, a LAN bracket before its teams are known (`lan-bracket`), `prizes` (on in seed-grupy, off elsewhere), `pickem`, `fantasy`, `cards` and `previous-edition`. Run it again at any time; it replaces the seed tournaments and touches nothing else. Other phases and facts:

```bash
npm run db:seed -- --phase seed-liga=finished --phase seed-swiss=registration
npm run db:seed -- --only seed-grupy --phase seed-grupy=mid-season
npm run db:seed -- --facts none                 # the tournaments without the facts
npm run db:seed -- --fact walkover --fact casters
```

Phases are `registration`, `draw` (sign-ups closed, nothing drawn), `mid-season`, `matchday` (the next round today: some matches over, one in progress with a game won and the next under way, the rest later), `playoffs` (formats with playoffs) and `finished`. Tests get the same with `buildSeed({ now, all: true, facts: FACTS })`; `buildSeed({ now })` alone is still the four tournaments without facts.

`dev:local` serves the database folder over the PostgreSQL protocol on `127.0.0.1:54329` and starts `next dev` with every secret blank and `PLATFORM_ROUTING=on` (below). With `--start` it runs `next start` on the last production build instead, for measuring one (`node scripts/tools/build-offline.mjs` builds it). It also blanks every value from `.env` files, so a `.env.local` with real credentials cannot reach a local run. Options: `--port 3200`, `--db-port 54330`. Port 3000 is refused, because the owner's own dev server uses it. Stop it with Ctrl+C. Only one process can open the database folder: stop `dev:local` before running `db:seed` again.

**What works locally.** Only pages moved to the new platform read the local database. So far that is, for every tournament in it, `/<slug>/teams` with every team and player, `/<slug>/schedule` with its steps, `/<slug>/matches/<match>` (WP-09c, WP-09e), the tournament frame of every page (navbar, theme, title, preview image `/<slug>/opengraph-image`; WP-08), `/sitemap.xml` (it lists the tournaments and their pages) and `/robots.txt`. A slug the database does not have, or a draft, answers 404 on every page. The card game prototypes (`/prototype/cards/game`, `/prototype/cards/match`) need no database. The other pages (in `src/app/[tournamentSlug]/(legacy)/`) are still the old site's: they render inside the new frame and show no data, because they read Firestore from the browser and the local run has no Firebase project. Each work package that moves a page makes it work here.

**The real tournaments locally.** The import tool writes the four captured tournaments into the same folder (stop `dev:local` first): `npx tsx scripts/import/index.ts --from ../overhaul/data-exports --db .local/pglite`.

Their images are on the old site's bucket, so a build shows the originals (a background of 23.8 MB among them) unless `NEXT_PUBLIC_UPLOAD_BUCKETS=tournament-tracker-f35tb.firebasestorage.app` is set for the build and for `dev:local`: then the image optimizer makes small copies, as it does in production. Staging sets it among the Vercel project's variables for the same reason.

**New pages against old pages.** `npx vitest run _parity` compares the teams page, the schedule and the match dialog with what the old pages showed, field by field: on the two fixtures always, and on the four full captures when `data-exports/` is at hand (next to this worktree's `overhaul`, or in `IMPORT_DATA_EXPORTS`). `PARITY_REPORT=<file>` also writes every difference with its cause; that file holds real data, so it is never committed.

**The new platform in front of the old site** (ADR-15, `src/platform/routing/rules.mjs`). Three variables, read by `next.config.mjs` when the app is built (`next dev` reads them when it starts), never at run time: a change needs a new build or deployment, and a malformed value fails the build:

| Variable | Meaning | Local | Staging preview |
|---|---|---|---|
| `PLATFORM_ROUTING` | `on`: moved pages of tournaments not on the old site render from PostgreSQL; the rest is forwarded. Anything else: everything as before WP-06 | `on` (set by `dev:local`) | `on` |
| `LEGACY_ORIGIN` | the old site's address; unset means nothing is forwarded | unset | the old site's hosting address |
| `LEGACY_SLUGS` | comma-separated slugs the old site still serves; they are forwarded whole | unset | every captured slug that is not imported into staging |

**Performance budgets** (WP-11, `scripts/measure/budget-table.ts`, `docs/overhaul/spikes/WP-11.md`). CI runs them; here:

```bash
npm run budgets:build                                  # a production build that says what its files are made of
npm run budgets                                        # every page's script against its budget, a few seconds
npm run dev:local -- --start --port 3108               # serve it (npm run db:seed first)
npm run budgets -- --base http://localhost:3108 --channel msedge    # and the pages in a browser, two minutes
```

The report is in `.local/budgets`. Run the last one alone: paint times of a busy computer are not the page's. After `db:seed`, delete `.next/cache/fetch-cache`.

**Flow 1** (`scripts/smoke/shell.config.ts` says how to run it) has all its data after `npm run db:seed`, `npm run db:seed -- --only seed-lan --phase seed-lan=registration --facts none`, `npm run db:moment -- --tournament seed-grupy --every` and `npm run db:moment -- --tournament seed-swiss --at finished`, with `SHELL_SIGNUPS=seed-lan`. This is what CI does.

**Limits by address** (`src/platform/http/client-address.ts`, the numbers in `limits.ts`). A signed-in person is counted by account, a guest by address. Two variables, read at run time:

| Variable | Meaning |
|---|---|
| `CLIENT_ADDRESS_HEADER` | on a host that is not Vercel: the header in which its own proxy writes the visitor's address. Name only one that the proxy always overwrites or appends to |
| `VISITOR_PROXY_SECRET` | 32 characters or more, the same in the site that forwards visitors to this one. That site then sends it in `x-visitor-proxy` and the visitor's address in `x-visitor-address` |

**A condition for going live on dota2inhouse.pl.** The community site forwards every visitor of that address, so to this app they all have one address until the community site passes their own on. Without `VISITOR_PROXY_SECRET` this app therefore treats every address as many people's, and a guest's limits are the `shared` ones: everybody together gets 100 Steam checks in 10 minutes instead of 10 each, for example, and one careless or hostile visitor can use them up for all guests. To end that, in this order: the community site sends the two headers on every forwarded request and deploys; then the same secret is set here and this app is redeployed. In the other order the community site's own address would count as one visitor's, with a single visitor's limits.

On a developer's computer no address is known, and all callers share one limit.

**The ops endpoints** (WP-07, `src/platform/ops/`). `PLATFORM_OPS_SECRET` switches on two endpoints for the measuring scripts and operators: `POST /api/platform/ops/invalidate` (body `{"slug": "pdl-s2"}` for the whole tournament, or with `"change": "teams"` for one kind; an audited command) and `GET /api/platform/ops/probe?slug=pdl-s2` (timed database reads, never cached). Callers send `Authorization: Bearer <secret>`. Without the variable, or with a value shorter than 32 characters, both answer 404; a wrong secret gets 401. The secret gives a system actor that may only invalidate caches and read the probe. Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` and give the same value to the scripts (`--secret`, or `PLATFORM_OPS_SECRET` in their environment): `ttfb.ts --slug`, `invalidation.ts` and `concurrency.ts` use them. They replace the hosting trial's endpoints under `/api/platform/trial/` (behind `PLATFORM_TRIAL_SECRET`), removed on 2026-11-24.

**Sign-in for the new platform's routes.** Commands verify the Firebase ID token against the project in `FIREBASE_PROJECT_ID`, else `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (`src/platform/auth/token.ts`); without either, a request that carries a token fails with 500 and anonymous requests still work.

**A local PostgreSQL instead of PGlite.** Any PostgreSQL 15 or later on this machine works; give its address:

```bash
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres npm run db:seed
DATABASE_URL=postgres://postgres:postgres@localhost:5432/postgres npm run dev:local
```

The scripts accept only an address on this machine (`localhost`, `127.0.0.1`, `::1`) or CI's container (`postgres`). They never read `.env` files.

**The heroes' films.** On Start and in Statystyki the page's main hero, and any other under the pointer, moves: a film of Valve's drawn exactly over its picture (`src/ui/hero-figure`). The films are not in the repository (small copies are 90 MB, Valve's originals several times more). `NEXT_PUBLIC_HERO_FILMS` is the address of the folder that holds them as `<Valve's name>.webm` (`axe.webm`), read when the app is built; without it every hero is a still picture. On this machine the small copies are in the navigation prototype's `public/prototype-heroes`: copy that folder into the worktree's `public` (it is ignored by git) and set `NEXT_PUBLIC_HERO_FILMS=/prototype-heroes`. They never play on a phone, with reduced motion or in Safari, which shows a WebM's transparent background black.

**Team colours.** A team's colour and the way its logo stands in a stripe are stored in `teams.crest`. The import reads them from the logos; for a database imported earlier, stop `dev:local` and run `npm run db:crests` (local databases only). Both fetch logos only from the upload buckets they are told of, so set `NEXT_PUBLIC_UPLOAD_BUCKETS` for them as for a build; run `db:crests` once more after pulling WP-09e's review fixes, which store whether a logo is a flag.

**Season moments: the real tournaments at any moment of their season** (WP-86, `scripts/moments/`). The imported tournaments are the end of each season. `db:moment` copies one, or a seed tournament, to a new slug as it stood at a moment, with every time moved so that the moment is now; the copy is an ordinary public tournament, so every page shows it as if the season were at that point today. Stop `dev:local` first (or give the running site's database with `--database postgres://postgres:postgres@127.0.0.1:54329/postgres`, see below).

```bash
npm run db:moment -- --tournament wiosenna --at matchday     # -> /wiosenna-matchday
npm run db:moment -- --tournament pdl-s2 --every             # one copy per moment it has
npm run db:moment -- --tournament pdl --at 2026-03-05T21:30:00+01:00   # -> /pdl-at-20260305-2030
npm run db:moment -- --list
npm run db:moment -- --remove --slug wiosenna-matchday
npm run db:moment -- --remove --tournament wiosenna          # every copy of Wiosenna
npm run db:moment -- --remove --all
```

A local database imported before 2026-12-29 has one prize for Wiosenna instead of the seven its organizer lists, and no sponsor in the navigation. `npx tsx scripts/import/local-owner-data.ts` writes them into it and into its copies, with `dev:local` stopped; it refuses any database that is not on this machine.

| Moment | What the copy shows | When, in the source's own data |
|---|---|---|
| `registration` | sign-ups open, about three in five of the teams in, nothing drawn | just after a team signed up, before sign-ups closed |
| `draw` | sign-ups closed, every team in, no groups filled and no match | halfway between the close of sign-ups and the draw |
| `stage` | the first stage half played, no match in progress | half an hour after a match ended, from the middle of the stage on |
| `matchday` | exactly one match live, with a game won and the next under way (always), and other matches that day over and still to come where the data has such a moment; otherwise matches on one side only. Today: PDL and Wiosenna get both sides, Letnia and PDL S2 only matches already over that day. The tool prints how many are on each side | any day and stage of the season, the busier day and the first stage preferred |
| `playoffs` | the bracket under way, before the final is decided | half an hour before the second semifinal |
| `finished` | everything played | the next day |
| a date | the season at that time | `--at` with a zone, e.g. `2026-06-10T19:30:00+02:00` |

The moment is chosen from the tournament's own data, and nothing in the copy knows what came after it: later sign-ups, the draw, results, games, player statistics, walkovers recorded later (a match played before a disqualification keeps its real score), bans, coaches, stand-in and reschedule answers, penalties, news, Pick'em and Fantasy entries are left out, Swiss rounds and bracket slots appear only once they were known, and a match whose new time was agreed later still stands at its old time with the proposal waiting. A moment a tournament's data does not reach is refused with the reason, for example `/pdl has no "playoffs" moment: it has no playoff bracket in the data` or `/pdl-s2 has no "finished" moment: it has not finished in the data`. Running the same command again replaces the copy. The copy leaves out the card game's collections, captain-change codes and domains, and belongs to no series (so the source's list of editions does not show it). It has no live hooks: no Valve league id (so the results sync never imports games into it), the lobby bot and automatic result sync off. Groups exist before the draw, without teams: they are the format the organizer sets up with the tournament. A copy is listed like any tournament (the site map lists every tournament that is not a draft; no listing reads `visibility` yet), so remove copies before a database is shown to anyone.

**Which tournaments it may write and remove.** It uses the seed's target checks (`scripts/db/target.ts`): a local database always, staging only with `--staging` and only when the database itself says it is staging, never anything else; it reads no `.env` file and no service account. `--site`, which sends `PLATFORM_OPS_SECRET`, takes only an address on this machine unless `--staging` is given. A copy is marked three ways: its id is `moment-<slug>`, its `created_by` is the tool's own user `dev-moment-tool`, and the row `dev.moment_copies` in `app.platform_settings` lists it. It writes over, and removes, only a tournament that has all three marks, and it only reads the source.

**With the site running.** The site keeps what it read in its data cache, in `.next/cache`, and the cache survives a restart: after replacing or removing copies without `--site`, delete `.next/cache/fetch-cache` before starting the site, or it shows the earlier copies. To change copies while `dev:local` runs, give the tool the served database and the site, with the same `PLATFORM_OPS_SECRET` in both, so it refreshes the cache of every copy it writes or removes:

```bash
PLATFORM_OPS_SECRET=<32+ characters> npm run dev:local -- --port 3300 --db-port 54331
PLATFORM_OPS_SECRET=<same> npm run db:moment -- --database postgres://postgres:postgres@127.0.0.1:54331/postgres --site http://localhost:3300 --tournament wiosenna --at matchday
```

**Signing in as a person.** Not possible locally yet. `dev:local` points the browser at a placeholder Firebase project (`demo-dota2inhouse`) whose sign-in fails, the browser code never connects to the Firebase Auth emulator (no `connectAuthEmulator` in `src/lib/firebase.ts` or `src/features/accounts/browser-auth.ts`), and the server verifies tokens only against Google's keys (`src/platform/auth/token.ts`), which an emulator's unsigned tokens would fail. What is missing, and the package it belongs to, is in `docs/overhaul/spikes/WP-86.md`. The seeded people exist in the database already: the organizer `seed-admin` (admin of every seed tournament), the captains `seed-captain-<n>` (each team's `captain_user_id`), the casters `seed-mmr-caster-1` and `-2`, and the stand-in `seed-liga-standin`.

**Starting over.** Stop `dev:local`, delete the `.local` folder, and run `npm run db:seed`.

**Checks.** CI runs the same commands on every push (`.github/workflows/ci.yml`):

```bash
npm run typecheck
npm run lint
npx vitest run --project unit          # unit and component tests
npx vitest run --project db            # database tests, on PGlite
npm test                               # both
node scripts/tools/build-offline.mjs   # production build, every secret blank, network refused
```

`build-offline.mjs` fails if anything in the build tries to open a network connection; a build must read no database and download nothing. Delete `.next` afterwards; it is large.

Tests that need the Firebase emulators (file names ending in `.emulator.test.ts`) say in their first lines how to run them, for example:

```bash
firebase emulators:exec --only firestore,auth --project demo-merge "npx vitest run src/__tests__/account-merge.emulator.test.ts"
```

**A plain `npm run dev` or `npm run build`.** These load `.env.local`. Copy `.env.local.example` and fill it with staging values only. A local build with production credentials once read production data.

## Staging

Staging needs the owner's accounts. They exist (question 5 in `docs/overhaul/STATUS.md`), and `docs/overhaul/SETUP_STAGING.md` says where each value comes from. The values are in `.env.staging.local` in the `overhaul` worktree (git-ignored; never print it or paste it into a chat), in the repository's GitHub secrets, and in the Vercel project's preview variables.

**Marking the database as staging.** The seed and the CI migration job refuse a remote database unless its own settings say it is staging. After the first migration, write that once, in the Supabase SQL editor or with `psql`:

```sql
insert into app.platform_settings (key, value) values ('environment', '"staging"')
on conflict (key) do update set value = excluded.value;
```

**Migrations** reach staging only through the GitHub workflow `Staging migrations` (`.github/workflows/staging-migrate.yml`). It runs when a merge to `overhaul` changes `drizzle/`, or by hand (Actions, then Run workflow), and it waits until someone approves it. It does nothing until the owner switches it on:

```bash
# 1. The environment with a required reviewer. Its branch rule (overhaul only) and the reviewer
#    are set on the website: Settings -> Environments -> staging. Or from the terminal:
gh api -X PUT 'repos/{owner}/{repo}/environments/staging' \
  -F "reviewers[][type]=User" -F "reviewers[][id]=$(gh api user --jq .id)" \
  -F "deployment_branch_policy[protected_branches]=false" -F "deployment_branch_policy[custom_branch_policies]=true"
gh api -X POST 'repos/{owner}/{repo}/environments/staging/deployment-branch-policies' -f name=overhaul
# 2. The database secret belongs to the environment, so only an approved job on overhaul can read it.
#    (SETUP_STAGING.md step 6 set it as a repository secret; set it here and delete that one.)
grep '^DATABASE_URL_SESSION=' .env.staging.local | cut -d= -f2- | tr -d '\r' | gh secret set DATABASE_URL_SESSION --env staging
gh secret delete DATABASE_URL_SESSION
# 3. Switch it on.
gh variable set STAGING_MIGRATIONS --body on
```

The job uses the secret `DATABASE_URL_SESSION` (the session pooler, port 5432) and runs `npm run db:migrate -- --remote --expect staging`, which refuses a database that says it is something else. It also stops if the environment has no required reviewer.

**Seeding staging** (the owner, from the `overhaul` worktree, after the migrations):

```bash
DATABASE_URL="$(grep '^DATABASE_URL_SESSION=' .env.staging.local | cut -d= -f2- | tr -d '\r')" npm run db:seed -- --staging
```

This is Git Bash syntax; it reads the session-pooler address from the file for that one command and prints nothing secret. Real tournaments reach staging only through the import tool with `--anonymize` (WP-33).

**Previews.** Each push of a `wp/*` branch builds a Vercel preview against staging (`.github/workflows/preview.yml`). The preview uses the Vercel project's preview variables, which are the staging values. To switch it on:

```bash
gh secret set VERCEL_TOKEN                    # a token scoped to the team that holds only this project, with an expiry
gh variable set VERCEL_ORG_ID --body <orgId>          # both ids are in .vercel/project.json
gh variable set VERCEL_PROJECT_ID --body <projectId>  # of the linked overhaul worktree
gh variable set STAGING_PREVIEWS --body on
```

Do not use an account-wide token: the same Vercel account holds the community site, which is production for dota2inhouse.pl. The workflow gives the token only to the Vercel steps, not to `npm ci` or the branch's code. The Vercel project is not connected to GitHub; keep it that way, or Vercel would build every push a second time and deploy `overhaul` to its production address.

The preview address appears on the workflow run's summary page. A branch that adds a migration needs the staging migration first, or its preview fails on the new tables. Nothing in these workflows deploys to production.

## Production

**The old site (today).** Production is the branch `feature/multi-tournament-platform`. Only the owner deploys it, from the main working copy:

```bash
firebase deploy --only hosting --project tournament-tracker-f35tb
```

From WP-03 on, the site reads its own address and the origins it trusts from environment variables instead of constants in the code. The production branch does not have WP-03. If WP-03, or `overhaul`, is ever built for the old production hosting, these must be set for that build, or server actions, Steam and Discord linking, card-duel requests, notification links, `robots.txt` and the assets all point at `localhost`:

```bash
NEXT_PUBLIC_SITE_URL=https://dota2inhouse.pl
ALLOWED_ORIGINS=https://www.dota2inhouse.pl,https://tournament-tracker-f35tb.web.app
NEXT_PUBLIC_ASSET_ORIGIN=https://tournament-tracker-f35tb.web.app
```

The sitemap of such a build also needs `DATABASE_URL`; without it the sitemap lists only the home page.

A push of that branch also redeploys the lobby bot on Railway, so it is pushed only when the bot should restart, and never while a game is being played. Agents never deploy, never push that branch, and never use the production service account.

**The new platform (later).** It does not exist yet. Go-live step one (WP-35) creates the production database and the Vercel production deployment, which then deploys from `overhaul`. Migrations reach it through an approved CI job like staging's. No build and no CI job holds production's database secret before then.

**The smoke test** runs after every go-live step and production deploy. It opens the home page and `/teams` and `/schedule` of two tournaments, and fails on an error status, an empty page, an error title or a console error. It never signs in and refuses every request that could write, so it is safe against production. From the terminal:

```bash
npx playwright install chromium       # once
SMOKE_BASE_URL=https://<address> npm run smoke
SMOKE_BASE_URL=https://<address> SMOKE_TOURNAMENTS=letnia,pdl-s2 npm run smoke
```

`SMOKE_BROWSER_CHANNEL=msedge` uses the installed Edge instead of downloading a browser. On GitHub: Actions, then Smoke test, then Run workflow, with the address. The default tournaments are `pdl-s2` and `wiosenna`.

## The lobby bot

The bot is in `bot-worker/`. Only compiled `dist/*.js` is committed (there is no TypeScript source), so edit `dist/` directly. `dist/` is git-ignored but tracked, so a new file under it is added with `git add -f <file>`.

To run or test it locally, a plain `npm install` is not enough: node-dota2 and steam need protobufjs 4 nested in two places and a patched `CSODOTALobby` proto. `setup-local.js` does what the Dockerfile does:

```bash
cd bot-worker
npm install
npm run setup:local        # idempotent; needs the network once
# bot-worker/.env from bot-worker/.env.example, then:
node dist/diagnose.js --bot-id=<botAccountId>
```

Pause the Railway service, or use an idle bot account, before logging one in locally: the same Steam account logged in twice kicks itself. CI tests the bot with fakes only and builds its image without pushing it.

## Files that are not in git

| File | For | Notes |
|---|---|---|
| `.env.local` | a plain `npm run dev` or `npm run build` | From `.env.local.example`, with staging values. Not needed for `dev:local`. |
| `.env.staging.local` | staging, in the `overhaul` worktree | From `.env.staging.example`; `docs/overhaul/SETUP_STAGING.md`. |
| `bot-worker/.env` | running the bot locally | From `bot-worker/.env.example`. |
| `.local/` | the local database and smoke test results | Delete it to start over. |

Rebuildable, never copied: `node_modules/`, `.next/`, `bot-worker/node_modules/`.
