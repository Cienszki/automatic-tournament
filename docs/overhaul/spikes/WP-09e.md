# WP-09e: Drużyny, a team's page and a player's panel

Written on 2026-12-29 by Opus, on branch `wp/09e-teams`. The approved prototype screens ("Pasy", "Herb", Skład, Mecze, Styl gry, the player's panel) stand on the real site, on server data. The prototype was ported, never imported.

## What was built, and where

- **Routes** `src/app/[tournamentSlug]/(site)/teams`: `layout.tsx` (the band and the sign-ups; it stays mounted from team to team), `page.tsx` (the first team), `[teamId]/layout.tsx` (the team's three columns), `[teamId]/players/[playerId]/page.tsx` (the panel over Mecze and Styl gry). All static, kept until the teams, matches or statistics change. `load.ts` puts the season together once per render.
- **`src/features/teams/domain`** (pure, tested): `season` (line-ups, slugs, finding a team or a player), `directory` (each team's header), `band`, `stripes` (widths), `matches`, `team-page`, `player-page`, `colors`, `crest`. Every number comes from the stats feature's model; nothing is counted twice.
- **`src/features/teams/components`**: `TeamsSection`, `Stripes` ("Herb"), `TeamHead`, `TeamColumns`, `Roster`, `Matches`, `Style`, `PlayerPanel`, `HistoryChart`, `SignUpsStrip`, `Tips`, and three style sheets. The page is composed by CSS container queries alone; JavaScript reads only how many match lines fit.
- **Addresses** (`src/features/site/domain/slugs.ts`): `/teams/<team>/players/<player>`, slugs from the names, Polish letters turned into plain ones, a number added where two names give one slug (the earlier sign-up keeps the plain one). A team's or a player's old id, `/teams?team=<id>`, `?view=teams` and `?view=team` lead to the new address (307): the middleware sends them to `/team/<id>` and `/team/<id>/<player id>`, dynamic pages that know the names. The static pages cannot answer with a redirect, because Next writes `Location` twice when it renders one of theirs for the first time, and a program joins the two into a wrong address. The address of a player who left leads to the team, and an id without a capital letter (only the seed's) to its name, in the browser (`Moved`, in the site feature). Matches work the same way: `/matches/<id>` goes to `/match/<id>`, which answers once (308), and Terminarz's steps go on in the browser from a day or `playoffs` that is not their own address (200, not indexed).
- **Logos** (`teams.crest`, migration `0003_team_crest.sql`, additive): the logo's colour, and for a drawn logo its background and how far the drawing reaches, so a slanted space never cuts it. `crestOf` works it out from pixels; a logo without a background is stored as a flag or a photo. The import stores it, `npm run db:crests` fills what is missing in a local database; both read logos over https from the upload buckets only (`NEXT_PUBLIC_UPLOAD_BUCKETS`), up to 10 MB and 100 million pixels. The value is checked against its schema on write and on read. A team without a usable colour gets one of ten, picked by its id, never like its neighbours'; a later sign-up never changes it.
- **Matches** are the schedule's (`schedule.season` in `domain/season.ts`): the day, state, result, next match, round names, address and words are the ones Terminarz and the match window use, so the pages cannot disagree. A match opens its window over the team's page or the panel; the arrow keys are the window's while it is open, and Back or Escape returns to the same place on the page.
- **Frame:** ← and → can lead to neighbours that are not tabs (`setBeside`), a move inside Drużyny keeps the page (no "Mgła"), search leads to teams and to players' panels.
- **Site map:** `/teams` and every team that was not rejected.
- **Removed:** S12's `/teams` view, the one-page home's teams section (`src/components/teams-section/TeamsSection.tsx`, `data.ts`; `fit.ts` stays, other pages use it). The old home, its navbar and its standings link to the new pages.

## FEATURES "Drużyny, a team and a player"

| # | Row | State |
|---|---|---|
| 1 | Crests, chosen team lit, colour from the logo | Built as "Pasy". The order is alphabetical, as approved, not by sign-up |
| 2 | Banner with name, tag, division, status, motto | Built. The division or group stands beside the tag where a stage has several (the prototype had none). Warning, ban and elimination show in the season; pending, verified and rejected before the draw |
| 3 | Numbers with explaining tooltips | Games, fantasy points and total MMR built, each with its place among the teams and a tip. Series and win % are not in the approved header |
| 4 | Form bars | Not in the approved design: Mecze shows the results themselves |
| 5 | Captain's Discord with copy | Built |
| 6 | Next match | Built: the first row of Mecze, with the time left. The row opens the match; the band is one click from the opponent |
| 7 | Last series | Dropped (owner) |
| 8 | Line-up | Built, with role tips, best player ringed, substitutes and coach |
| 9 | Matches as games | Built: kills, length, both line-ups, paged when even the lines do not fit. A row opens the match, not the opponent |
| 10 | Style with tips | Built, and the first pick |
| 11 | Hero strips | Built: 2 to 4 of each, by the window's height |
| 12 | Before the season: pub heroes | Built |
| 13 | Player's links | Built, from the Steam id or the profile address |
| 14 | Smurf accounts | Built: up to three, each with its links |
| 15 | Player's numbers, heroes, history | Built, with the chart. Win % is not in the approved panel (games won and lost are) |
| 16 | Esc | Built: the player's panel, then the team, then Drużyny |
| 17 | `?team=` | Built (307) |
| 18 | Animation | "Herb"; none with reduced motion |
| 19 | No teams yet | Built, with places taken, time left and "Zapisz drużynę" |
| 20 | Arrows, swipe, previous and next player | Built |

## Compared

Beside the prototype at 1920×1080, 2560×1440, 3440×1440 and 390 px on PDL S2 and Wiosenna, at 1920×1080 on PDL and Letnia, and on the copies (registration, match day, finished). What still differs comes from the data (the prototype's season stops after round 1), from the group beside the tag, from logos whose colour the prototype had by hand, and from the phone's bars (WP-09h).

Parity (`_parity/team-numbers.db.test.ts`, `parity.db.test.ts`): record, points, picks and bans, MMR and every player's games equal the published dataset for PDL S2, Wiosenna and PDL; Letnia's equal its captured documents. The first picks and every match (score, each game's length, kills and winner) equal the captured documents of all four, but for eight matches named in the test: four the owner corrected, and four of Letnia whose documents name a wrong team. PDL needed the owner's correction of two swapped accounts applied to the published side. Three Wiosenna teams' MMR differs (Keo Esports +103, SEX +14, Samci Savci -1), because the published site counts the copy on the team (SCHEMA.md 7.6).

## Measured (production build, `build-offline`, Edge)

- **Statements** on a cold cache: 5 for the teams (`TEAMS_READS`, tested whatever the number of teams), 8 for the schedule, and the stats feature's own dataset reads; none once kept. The site map reads every tournament's teams in one.
- **HTML:** 176 kB (27 kB gzip) for a team of PDL S2, 278 kB (40 kB gzip) for one of Wiosenna's 22 teams.
- **JavaScript:** Drużyny's own chunk is 13 kB gzip. The page loads 304 kB with the frame, whose layout alone is 291 kB (Firebase sign-in among it). Next's table says 310 kB for `/teams` because it now counts the frame's files; for `/schedule` it leaves them out (139 kB).
- **A move to the next team** by key: 49 ms, one request for the page, the rest pictures. A player's panel after a hover: 52 ms.
- **First view on a slow phone** (`filmstrip.ts`): first paint at 1.2 s with text and the team's logo, layout shift 0, no preload warning. The other teams' logos load after the page's background. One font file still comes late, Oxanium SemiBold: only the phone's old tab bar uses it (WP-09h replaces it).
- **Flow 1** (after the merge with WP-09c): 41 passed, 1 skipped (keys on a phone). It opens a team, a closed series and a player, moves with the keys, opens a match over a team and over a panel, and checks the old ids with exactly one `Location` header, `?team=` and the 404s.

## Changes of behaviour

- `/teams` opens the first team instead of a wall of cards; `/teams/<id>` leads to a readable address instead of `/teams?team=<id>`.
- The one-page home has no teams section; its navbar and tables lead to the new pages, and it no longer reads the teams from Firestore.
- A played match stands on the day of its games, not on the day it was set for (29 matches of the four tournaments have games of another day). A walkover that never had a time shows none.
- Search finds players at their panel. `ErrorBoundary` lets Next's not-found and redirect pass.

## Deviations

- No elimination worked out by the page: only the stored status, and not once the tournament is over (then most teams are out).
- A showmatch, an extra match, a replay and the match it replaced say so in place of their round, as on Terminarz.
- Links use weight 700 where the prototype has 600, so the page needs no fourth font file.
- A flag has its glow but no large faded mark behind the header: that was the pale rectangle of Team Poland. A flag is at most three even colours over nine tenths of the picture; every photo has its mark.
- The narrowest phones (under 372 px) show one hero per player instead of two, so that a long name stands whole.

## Left for other packages

- Working out `teams.crest` when a logo is uploaded: the package that builds the upload (WP-17, WP-18). Until then a changed logo falls back to the picked colour and fills its space as a photo.
- The site map reads every tournament's teams itself: keep it whole in one cached value (WP-43).

## Questions, with recommendations

1. **A team's address follows its name**, so a rename breaks a shared link. Recommended: store the slug at sign-up (and the old ones) with WP-17's rename command.
2. **The captain's Discord name is public**, as on the live site; the new schema calls it private for admins. Recommended: keep it shown, it is how captains find each other, and say so in the sign-up form.
3. **Why a team was banned** is stored and not shown. Recommended: keep it hidden.
4. **Places for PDL S2's sign-ups** have no limit stored, so only the number signed up shows. Recommended: set the limit in the wizard (WP-18).
5. **Rejected sign-ups** are in no list (the band, search, the site map), before the draw and after it, and count in no place and no sum; their own address still opens a grey page that says "Odrzucona". Recommended: leave that page out of the public site when WP-17 builds the decision.
6. **Parts of kept rows that the approved design leaves out:** the team's series won, drawn and lost and its win % (row 3), the bars of its form (row 4), and a player's win % (row 15). The games won and lost, and the results themselves in Mecze, say most of it. Recommended: follow the approved design.
