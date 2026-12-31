# WP-09f: Statystyki, Rankingi and Przygotowanie do meczu

Written on 2026-12-31 by Opus, on branch `wp/09f-stats`. The pages approved in `NAVIGATION.md` section 15 stand on the real site, on server data. The prototype was ported, never imported, and still builds.

## What was built, and where

- **Routes** `src/app/[tournamentSlug]/(site)/stats`: `layout.tsx` (the two rows of tabs and the directory of players and teams), one folder per page, `load.ts` (every cached read), `page-of.tsx` (a page's frame: tournament, title, the state before the first game). All `force-static`. `(site)/prep` is a page outside the tabs: `/prep` (choose the teams) and `/prep/<us>/<them>`.
- **`src/features/stats/domain/views`** (pure, tested): what each page shows, worked out on the server from WP-15's `computeTournament` and dataset, so a page receives its answer and never the whole season. `domain/lab.ts`, `metrics.ts`, `achievements.ts` and `season.ts` are the live rules, moved.
- **`src/features/stats/components`**: `pages/` (one file and one style sheet per page), `pages/overview/` (Przegląd, its band, radar and five stages), `kit/` (tabs' form, faces, words, medals, swipe), `games/` (the three live games). The catalogue of pages is `domain/pages.ts`; each page is a route, so its code loads on first use.
- **`src/ui/hero-figure`**: a whole hero that comes out of the mist, stands as a picture and starts to move without a visible change. Start (WP-10) uses it too. The films' address is one variable, `NEXT_PUBLIC_HERO_FILMS` (`docs/DEV_SETUP.md`); without it the figure stays a still picture. The films never play on a phone or with reduced motion.
- **`src/features/draft-prep`**: `domain/` (line-ups, the plan, the draft, the text for Discord, all through the live engine `src/lib/draft-prep`), `components/` (Gracze, Ich drafty, Plan, Draft, Ściąga, Start; the phone page), `queries.ts` (stand-ins). Tournament games come from the stats feature's dataset in PostgreSQL.
- **Addresses**: `/stats`, `/stats/<page>` as section 15 names them, `/prep/<us>/<them>`. On the server `/rankings` redirects to `/stats/rankings`, `/stats/constellation` to `/stats/matchups`, `/stats/advanced` and `/stats/race` to `/stats`. Every choice on a page is in its address. The `?view=` addresses of the old home are WP-10's (its commit 337b8a5e).
- **Joined to the rest**: places, tabs, search, the match window's "Przygotowanie do meczu", the account's banner, the site map (`/stats` where a season is under way or over).
- **Removed**: the old home's stats section (`StatsHub.tsx`, `Advanced.tsx`, `overview-assets.ts`, `lib/stats-lab/teasers.ts`, its parts of `FullScreenHomePage` and `HomeNavigationContext`).

## FEATURES rows

"Statystyki" (the 20 pages, Przegląd, Rankingi):

| Row | State |
|---|---|
| Przegląd ("Scena") | Built, without Zagraj. The small Elo chart is built like Ranking Elo |
| Rankingi (rows 21, 22) | Built: teams and five roles. An entry leads to the team or the player's dossier; the hover card and drag to scroll are not in the approved page |
| Liderzy, Drużyna kolejki, Osiągnięcia, Rekordy, Kronika rekordów, Historie, Laboratorium, Dossier gracza, Giełda graczy, Lista tierów, Bliźniacy, Ranking Elo, Odciski palców, Kolekcja bohaterów, Bohaterowie, Draft, Meta, Duety i kontry | Built |
| Dotadle, Kto to?, Wyżej czy niżej | The live games, moved as they are. New ones wait for S17c (WP-99) |
| Zaawansowane, Wyścig | Dropped by the owner; their addresses redirect |

"Przygotowanie do meczu":

| # | Row | State |
|---|---|---|
| 14 | Five steps | Built: Gracze, Ich drafty, Plan, Draft, Ściąga |
| 15 | Choose us and them; open from a match | Built, and a captain's own next match |
| 16 | Line-ups with stand-ins, a player per slot | Built |
| 17 | Rivals' hero pools by period and source, order prediction | Pools and order built **from tournament games**. The period and the source (public ranked games) wait for **WP-66 parts 2 and 3** |
| 18 | Counter bans, ban plan, simulator, text for Discord | Built; the text equals the live tool's word for word (tested) |
| 19 | Public ranked history; choices remembered; "Jak korzystać" | Choices are in the address and remembered. The history waits for **WP-66**: its routes (`/api/draft-prep/history`, `/heroes`, `/context`) need Firestore. "Jak korzystać" is not in the approved design |
| 20 | Win chance | Built |

## Changes of behaviour

- The hub is pages with addresses, not a section of the home with `?view=`. Each page answers whole from the server.
- **Forfeited series count as series** in team records (the published dataset left them out). Games never did and do not.
- **PDL's Rankingi change.** The published lists counted 618 of the season's 1200 performances: players whose roster entry had no Steam account were left out. Given the accounts, the old calculator equals ours exactly (tested). PDL S2 and Wiosenna equal the stored lists, except two Wiosenna games the old lists counted twice. Letnia never had the page and now does.
- Letnia's published dataset had games with missing wards, one side's numbers, or no team; PDL a best of five stored as 2:0 and a series given to the wrong team; Wiosenna two games stored under two matches. Each is listed with its cause in `_parity/stats.db.test.ts` (`REPAIRS`).
- Elo's days are Warsaw days, not the visitor's.
- Preparation opens at `/prep/<us>/<them>`. It shows tournament games only, so rank, all-time games, the choice of source and the loading counter are absent until WP-66.
- A pending stand-in whose sign-up holds only a named Steam address is left out of preparation's list; the live tool asked Steam for the account.

## Who still uses the old dataset

`src/lib/stats-lab/build-dataset.ts` and `/api/stats/dataset` stay: the card game (`components/card-lab`, `src/server/card-lab/collection.ts`, WP-40), the caster corner (WP-38), the capture and card-simulation tools' tests, the prototype and the parity test. **No page of the new platform uses them** (`stats.spec.ts` checks every page's requests). `src/components/stats-hub/{catalog,Overview,…}`, `src/components/stats-lab/designs`, `src/components/draft-prep` and `RankingsView.tsx` are reached only through the prototype's "Obecna" version; they leave with it.

## Compared with the approved prototype

Real page beside the prototype's default version, viewed as contact sheets:

| Browser | Size | Theme | Pages |
|---|---|---|---|
| Edge | 1920×1080 | dark (PDL S2) and light (Wiosenna) | all 20 |
| Edge | 2560×1440 | dark | all 20 |
| Edge | 3440×1440 | light | all 20 |
| Edge | 390 px | dark | all 20 |
| Firefox | 1920×1080 | dark | all 20 |
| Edge | 1920×1080, 3440×1440, 390 px | both | Przegląd before the first game, on a match day, in the playoffs and after the season |
| Edge; Firefox at 1920×1080 | 1920×1080, 3440×1440, 390 px | dark, light at 1920×1080 | Przygotowanie: Start and the five steps |

Not compared: light at 2560×1440 and 390 px, dark at 3440×1440, Firefox at other sizes or in light, and pages other than Przegląd at each moment (they change only with the data).

The layouts are equal. What differs, and why:

- **Numbers, players and heroes.** The prototype cuts a season to its moment, and fantasy points are normalised to the season's average game length, so a cut season gives other points for the same games.
- **"Poprzednia edycja"** names another tournament: each local copy has its own.
- **Team colours** come from the crest, as on the rest of the site. The mark colour is a little lighter, for contrast.
- **Initials** follow Drużyny's rule: "E", where the prototype drew "ED" for Exotic_Deer.
- **Plurals** are proper ("1 gra", "2 gry"); the prototype showed a raw `nav.common.games` key.
- **Duety i kontry on a phone** fills the column; the prototype's list was narrower than the page.
- **The rail** shows the places of features that are switched on.

The comparison found and fixed: Drużyna tygodnia's dates broke hydration (Node and browsers space a date range differently), three pages were taller than the window, Snapfire was cut in Draft, three medals were packed too small on wide screens, and class names met those of Tabela and Terminarz. The style sheets of a visited place stay loaded, so `src/ui/style-names.test.ts` now fails when two features use one class name; the statistics use `stat-`.

## Measured

Production build (`scripts/tools/build-offline.mjs`, no network connection opened), one machine.

- **First-load JS**: statistics pages 317–330 kB (2–14 kB of their own), the games 336 kB, Przygotowanie 371 and 382 kB.
- **HTML, gzipped**: 32–52 kB; every page is served from the cache.
- **`filmstrip.ts`, 390 px, slow 4G, CPU 4× slower, three cold runs each** (Przegląd dark and light, Rankingi, Ranking Elo, Przygotowanie): layout shift 0 everywhere, no preload warning, no font jump.
- Medians of the first paint: Przegląd 1.4 s dark and 1.6 s light, the other three 1.0–1.1 s. Przegląd's largest paint came at 6.3 s, because the hero's picture waited for the page's script; after the fix it is 1.8 s (dark) and 2.0 s (light), and Wiosenna's hero shows at 4.2 s instead of 6.6 s. Without a script the heroes now show too.
- Oxanium Medium is preloaded in every place of a dark tournament, and none of the pages measured here uses it. That is the shell's list, unchanged here (question 4).

## Tests

- New: `domain/views` and the other pure functions, components, `queries`, `stats.spec.ts` (each page whole without a script, no Firestore or dataset request, addresses, redirects, the tab band in the same place), `_parity/stats.db.test.ts` (21 tests), `style-names.test.ts`, the hero figure, Przygotowanie (including the Discord text against the live tool's).
- Rankingi's entries got an id (it leads to the dossier), so `season.parity.db.test.ts` compares the published fields without it.
- Results on the final build: typecheck and lint clean (49 old warnings), no ratchet count up, no unreachable file; database tests 609 of 609; unit tests 2423 passed, 8 skipped.
- Playwright, Edge, phone and desktop: 69 pass, 13 skipped, 6 fail, none from this branch. Four are two tests of Drużyny whose selectors do not fit newer data (WP-10 has the fix). Two are Tabela's on a phone (question 5).

## Left for other packages

- **WP-66 parts 2 and 3**: public ranked history in Przygotowanie (period, source, rank, all-time games).
- **S17c / WP-99**: the new quick games. The three live ones keep their Polish text in the code and ask for the dataset in the browser, as today.
- **WP-10**: the old home's `?view=` addresses. `shell.config.ts` needs both `stats.spec.ts` and `start.spec.ts`; in `src/components/draft-prep/open.ts` this branch's version is the right one.
- **WP-38, WP-40**: the last users of the old dataset.
- The engine's reasons in `src/lib/draft-prep` and `src/lib/stats-lab` are still Polish strings in code.

## Questions

1. **Where do the hero films live?** They are 91 MB and not in the repository. Recommended: the video host the site already pays for (Bunny), as plain files behind its CDN, with `NEXT_PUBLIC_HERO_FILMS` set to that address. Until then the heroes are still pictures.
2. **PDL's Rankingi will show other numbers than the published ones** (the old lists left out 582 performances of players without an account). Recommended: show the right numbers; the old ones were a fault.
3. **Small touch targets on phones.** Rows of lists are 31–41 px high, team strips 32–34 px wide, and Laboratorium's points and the live games' buttons are small, all as approved. Recommended: leave them; the words, tabs and story bars have 44 px.
4. **Oxanium Medium** (12 kB) could leave the shell's preload list if no other place uses it. Recommended: check it when the shell is next touched.
5. **Tabela on a phone** (WP-09d, not changed here): with newer data one tie's mark is 15 px high, under the 44 px its own test asks for, and one Swiss page moves when its script starts. Recommended: a small fix on Tabela.
