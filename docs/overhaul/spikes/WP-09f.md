# WP-09f: Statystyki, Rankingi and Przygotowanie do meczu

Written on 2026-12-31 by Opus, on branch `wp/09f-stats`. The pages approved in `NAVIGATION.md` section 15 stand on the real site, on server data. The prototype was ported, never imported, and still builds.

## Progress

Done: every page, the tabs, search, addresses, the match window's link, the site map, removal of the old section, parity, unit and database tests, `docs/DEV_SETUP.md`.

Next: the rest of the comparison with the prototype (2560×1440, 3440×1440, phone, moments, Firefox), flow 1 and `filmstrip.ts` on a production build, ratchet, the status line.

## What was built, and where

- **Routes** `src/app/[tournamentSlug]/(site)/stats`: `layout.tsx` (the two rows of tabs and the directory of players and teams), one folder per page, `load.ts` (every cached read), `page-of.tsx` (a page's frame: tournament, title, the state before the first game). All `force-static`. `(site)/prep` is a page outside the tabs: `/prep` (choose the teams) and `/prep/<us>/<them>`.
- **`src/features/stats/domain/views`** (pure, tested): what each page shows, worked out on the server from WP-15's `computeTournament` and dataset, so a page receives its answer and never the whole season. `domain/lab.ts`, `metrics.ts`, `achievements.ts` and `season.ts` are the live rules, moved.
- **`src/features/stats/components`**: `pages/` (one file and one style sheet per page), `pages/overview/` (Przegląd, its band, radar and five stages), `kit/` (tabs' form, faces, words, medals, swipe), `games/` (the three live games). The catalogue of pages is `catalog.ts`; it loads each page's code on first use and prefetches the likely next ones.
- **`src/ui/hero-figure`**: a whole hero that comes out of the mist, stands as a picture and starts to move without a visible change. Start (WP-10) uses it too. The films' address is one variable, `NEXT_PUBLIC_HERO_FILMS_URL` (`docs/DEV_SETUP.md`); without it the figure stays a still picture. Never on a phone or with reduced motion.
- **`src/features/draft-prep`**: `domain/` (line-ups, the plan, the draft, the text for Discord, all through the live engine `src/lib/draft-prep`), `components/` (Gracze, Ich drafty, Plan, Draft, Ściąga, Start; the phone page), `queries.ts` (stand-ins). Tournament games come from the stats feature's dataset in PostgreSQL.
- **Addresses**: `/stats`, `/stats/<page>` as section 15 names them, `/prep/<us>/<them>`. `/rankings`, `/stats/advanced`, `/stats/race`, `/stats/constellation` redirect on the server. Every choice on a page is in its address. The `?view=` addresses of the old home are WP-10's (its commit 337b8a5e).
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
