# WP-09c: Terminarz and the match window

Written on 2026-12-29 by Opus, on branch `wp/09c-schedule`. S12's schedule view, its match dialog and the old home's Terminarz section are gone; Terminarz and the match window of the approved prototype (v10) stand in the frame, drawn on the server from PostgreSQL.

## What was built, and where

- **Terminarz**, `(site)/schedule` and `schedule/[step]`: folder tabs through the section's layout; Swiss rounds, matchdays, pages of days, playoffs and the LAN as steps. `src/features/schedule/domain` (pure): `season.ts`, `steps.ts`, `day-pages.ts`, `view.ts`, `words.ts`; components in `components/schedule`.
- **The opening step without a clock.** `openingStep` uses stored data only: the live match's step, else the step of the next match (a planned match that a later day already overtook does not count), else the first step after the last results that waits for times, else the last one. The HTML is therefore right in any cache; "dziś" and countdowns come in the browser, in space already kept for them.
- **The match window**, `(site)/@sheet/(.)matches/[matchId]` over any page of the frame and `matches/[matchId]` for a shared link (its step of Terminarz under it): `components/match`. Escape, Back, the scrim, the cross and a pull on a phone close it; ← → follow time and replace the history entry, so one Back always closes.
- **Addresses**: `matches.slug` (`drizzle/0002_match_slugs.sql`, additive, fills what is stored; `domain/match-slugs.ts` for the import and the seed): `team-poland-vs-uncreative-baboons`, `-2` for a second meeting, `semifinal-1`, `final`. An address by id leads to it (308, once, since WP-09e's merge: `/match/<id>`; an id that looks like a slug opens the match and the browser goes on). `matchPlace(match)` gives another feature its link.
- **One naming of playoff rounds**: `src/features/formats/domain` and the message namespace `rounds`.
- **The live endpoint**, `/api/v1/live?tournamentId=` (ADR-16): `LiveState` in `src/features/site/domain/live.ts`: `{ matches: [{ id, teams: [{ name, logoUrl, score } ×2], game, bestOf, stream }], next }`. The CDN keeps it 10 s; behind it are the schedule's cached rows. `LiveProvider` in the frame asks every 15 s while a match is live, or from 15 minutes before the next one until three hours after its start, only in a visible window; a change draws the page again once (`router.refresh`). **WP-09h reads `useLive()`** from `@/features/site/frame`.
- **Search** takes its matches (by slug) and steps from the schedule (`domain/find.ts`) instead of its own first cut.
- **Removed**: `src/components/schedule`, the home's section, S12's view and dialog, `/api/v1/matches/detail`, the messages `schedulePage` and `matchDialog`, the folder band's fixture. `MatchDetailModal` stays: `FixtureCrossbox`, `BracketMatchCard`, `MatchPanel`, `FormatFlow` and `TeamsSection` still open it (WP-09d, WP-09e, WP-10, WP-17).

## FEATURES "Terminarz and the match window"

| # | State |
|---|---|
| 1 | Superseded (2026-12-28): pages of days as tabs, no "x/y rozegrane" |
| 2 | Tabs say what is when, the live step has a dot, "dziś" in the day's heading; no months |
| 3, 4, 5 | Built (row 3: above) |
| 6, 12 | Dropped, as the table says |
| 7, 25 | Built: casters in the row and the window, with avatar and stream, co-casters |
| 8 | Built: "Zmiana terminu" while a request is pending |
| 9 | Built: the deadline ("do 15 lip") until both teams are known and the time is agreed |
| 10, 11 | Built: tiebreak, showmatch, rematch, "Powtórzony", walkover, Bo; winner in the accent, loser greyed |
| 13 | Built in the browser for the signed-in captain or player (`/api/v1/me/places`) |
| 14 | In the window only: "Przygotuj draft" opens today's `?view=prep` |
| 15 | Superseded by the tabs; in the window the arrows carry the neighbours' names |
| 16, 17, 18, 19, 20, 21, 22 | Built (18: divisions side by side; 20: the record before the round) |
| 23, 24, 26, 27 | Built |
| 28 | Built with tower damage instead of GPM and XPM (the approved design); MMR is in the line-ups, not in the games |
| 29, 30 | Built: a stand-in with "za X" and both MMRs, "Rezerwowi" only with registered substitutes |
| 31 | Built, except a running game's own board: no data for it exists (WP-13b) |

## Changes of behaviour

- The old navbar's Terminarz opens `/schedule`; the one-page home has no schedule section (its sections after it move up by one). `?view=schedule` still redirects.
- `/schedule` is in the site map.
- **The day of a finished match** is the day it was played: its planned time when its first game was on that day, else the first game's start (`playedAt` in `domain/played-at.ts`; forfeited games do not count, a walkover keeps the day it was set for). Moved by it: Sparta Orzechowo – Siusiaczki to 23 June, PDL S2's LATE-GAMING – KS Bystra to 26 October, nine matches of PDL and one of Letnia. The parity test names the cause (`playedDay`) and checks every finished match against the statistics' games, from which WP-09e's team page takes its day; WP-09e can take over `playedAt`.
- Two matches of Wiosenna whose times were never agreed on the old site were played; they are listed at their stored time. Walkovers without any time are not on the pages of days (26).
- A result counts from when it was there, so a walkover given weeks ahead overtakes nothing (`matchesAhead`): the opening step, the next match, each team's next match and the polling all follow it.
- A day that is not the first of its page shows the page and the browser goes on to its address (200, not indexed), because pages of days change their first day; only a match's id leads for good (308).
- A caster without a nickname is called "Caster": the account's own name may be a real one and is never read. "Oglądaj na Twitchu" only for a channel on Twitch, else "Oglądaj transmisję".
- A second import keeps the addresses stored and gives new matches free ones.
- A planned time is shown for captain-scheduled tournaments only when both teams are known and it is agreed, or while a request to move an agreed time waits.
- A match window opened on one page and left open updates itself while the match is live.
- An unknown match is a 404 page (S12 opened Terminarz).

## Deviations from the prototype, and why

- A live match shows its finished games and "Na żywo · gra n"; the prototype's running board and live kills were invented. No MVP on games of a match still played: the statistics count finished matches.
- A match's stored time is kept while it was played on that day; the prototype replaced one that was more than three hours off its first game.
- A Swiss shows the rounds that are known plus the stored `plannedRounds`; the LAN's tab comes with its matches. The prototype drew seven rounds.
- Stand-ins have no page to link to. A walkover inside a series is said in words ("Gra 3: walkower, wygrywa X").

## Measured (production build, Edge)

- Routes: `/schedule`, `/schedule/[step]`, `/matches/[matchId]` and the intercepted one are static (○). A cached page answers in 3 to 5 ms; HTML of PDL S2: Terminarz 97 kB, a match 221 kB (before compression).
- Opening a match from Terminarz: 132 ms, 2 requests (103 kB of page data before compression, 0.8 kB of script), no request to an API.
- JavaScript of a cold Terminarz: 310 kB gzip, of which 306 kB is the frame's (Firebase sign-in, Radix and the rest; not compared with the base branch). `next build` prints 302 kB for these pages and 139 kB for the old one because it now lists the frame's chunks with the page; the pages add 4 kB.
- Statements on a cold cache: the schedule 8, a match 7 more plus the statistics' dataset (11, shared by the tournament); 0 warm. The search 4 plus the schedule's; the live endpoint none of its own.
- Throttled phone (4G, CPU ×4), one or two cold runs each: FCP 1.0 to 1.4 s, CLS 0 on Terminarz and on a match, no preload warnings.
- First folder tab: 173.4, 16.1 at 1920×1080; 246.8, 20.3 at 3440×1440 (Terminarz has the prototype's wide column); 16, 62 at 390 px. No page keeps room for a scrollbar (owner, 2026-12-29), so on a page that scrolls the centred column stands half the bar further left (5 px with Windows' thin bar). Flow 1 measures the real tabs on every step, with a computer's scrollbars, and that nothing moves when a match opens or closes: the bar's place is kept only meanwhile.

## Questions (nothing waits for them)

1. **Playoff rounds not drawn yet.** Terminarz has no tab for a round nobody has planned. Recommended: keep; the organizer's `plannedRounds` adds the Swiss ones.
2. **Letnia's team logos** answer 404 in Storage, so its pages show the first letter. Recommended: take the files from the owner's copies in WP-33's import, if there are any.
3. **"Przygotuj draft"** cannot open the pair yet: `?view=prep` has no way to name it. Recommended: the package that moves the preparation adds it.
