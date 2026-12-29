# WP-09d: Tabela and Drabinka

Written on 2026-12-29 by Opus, on branch `wp/09d-tables`. The tables, a group with "Kto z kim", the Swiss chart, the LAN and the playoffs stand in the frame, drawn on the server from PostgreSQL. The old home's section, the old tables and brackets and their two Firestore hooks are gone. Built on WP-09c; no migration. WP-09e (Drużyny), WP-09g (Regulamin, Nagrody, Prywatność) and WP-09h (the phone's bar and sheet) are merged in.

## What was built, and where

- **Pages**, `src/app/[tournamentSlug]/(site)/(tables)/`: `tables`, `tables/[group]` (a group's name as its address, `/tables/grupa-a`; its id still opens it), `bracket`, `swiss`, `lan`; one layout with the folder tabs and one `load.ts`. All static, renewed by the data's tags. A page the format does not have is a 404.
- **`src/features/tables`**: `domain` (pure): `standings.ts` (every table through WP-13a's `computeStandings`, stored by one cached query), `view.ts` (what the pages draw), `sections.ts` (the LAN qualifier's tables by phase), `chart.ts` (the Swiss chart), `bracket.ts` (open slots, what lights up), `fit.ts` (a bracket's size), `preview.ts` (before the draw), `door.ts` (which pages a format has, where the rail's word opens). `components`: `TablesScreen`, `Crossbox`, `Ties`, `SwissChart`, `Bracket`, `MatchBox`, `Lit`.
- **`src/features/formats/domain`**: `bracket/` (the shape of any bracket), `table/marks.ts` (the organizer's marks, the lines of who goes on), `lan-qualifier/` (the qualifier's view model, from the old `format-preview/model.ts`; the prototype reads it now).
- **A bracket's size without a script.** The server writes container queries for each bracket (`fitCss`): which of six box sizes is used at which room. Nothing is measured in the browser and nothing moves after the first paint; where no size stays readable, the rounds stand one under another.
- **Old addresses**: `/groups`, `/divisions`, `/divisions/<id>`, `/playoffs` are route handlers (a redirect decided in a stored page sends `Location` twice); `?view=groups`, `?view=playoffs` and `&group=` go there from the middleware. 307, relative, one header. The one group of a LAN qualifier leads to `/tables`: it has no page of its own with another ranking.
- **Search** finds the groups, the chart, the LAN and the playoffs, by the rail's word and by the tab's ("tabela" finds Grupy, "swiss" the chart); `/tables` and the format's other pages are in the site map.
- **Lint**: a test may import another feature's `testing.ts` (proved in `boundaries.test.ts`).
- **Removed**: the home's section; `components/{divisions/{DivisionStandingsTable,FixtureCrossbox,InlineDivisionView,TeamLogo},pdl/DivisionTable,playoffs/*,format-preview/*}`; `hooks/{useDivisionData,usePDLData}`. After the merge with WP-09e only the captains' `MatchPanel` opened `MatchDetailModal`; it opens the match's page now, and the dialog and `lib/match-players-action.ts` are gone.

## One implementation with WP-09e and WP-09g

- **Crest.** `src/ui/TeamLogo.tsx` draws a team's logo everywhere; without one, the letters of its tag (`platform/text/letters.ts`) sized to the box. Drużyny's `Crest` and `CrestFill` (the stripes) use the same letters.
- **Places of a bracket and the champion.** `features/formats/domain/bracket/places.ts`, moved from `content`; the bracket's cup and Nagrody read it.
- **Who is sent on in the LAN qualifier.** `features/formats/domain/lan-qualifier/results.ts`, read by the tables and by Nagrody. A match's part of the qualifier comes from its slot and round, so the seed's LAN tournament draws its chart too.
- **Dates** come from one helper (`momentWords`): "niedz 12 lip, 21:00" in a bracket and the season's calendar, "niedz 12.07, 21:00" in Terminarz and the match window. Team links carry the team's slug.
- `_parity/places.db.test.ts` holds them together: places in the tables, the champion and the final, and who is out of the LAN race, on the four tournaments and the seed in five phases.

## On a phone, under WP-09h's bar

- The bar and the sheet call the place Drabinka in a Swiss tournament and Tabela elsewhere (`name` in the navigation model, the same as the rail's); under it stands the current tab.
- Nothing ends under the bar, at 390×844, 844×390 and 768×1024. Under 640 px a bracket is a list of rounds. On a phone on its side it is a tree in a pane of its own (it scrolls up and down in the pane, never sideways), or a list when its columns do not fit.
- Only "Kto z kim" scrolls sideways; it keeps the swipe to itself.
- Every target is at least 44 px: rows, heads, points of tied teams and crests are larger to a finger than they look. The one exception: the crests of teams that can still come, in a tree on a phone on its side or a tablet, where the cards have no room.
- The live state carries a team's tag, so the bar's crests without a logo are the same letters as everywhere.

## FEATURES "Tabela, groups, brackets, Swiss and LAN"

| # | State |
|---|---|
| 1 | Built: tabs by format; the rail's word opens the chart of a Swiss, else the tables, and the bracket or the LAN once the playoffs start |
| 2 | Built: the stages with the places taken, the tables empty with their marks and lines |
| 3, 9, 10, 11 | Built (10: tabs instead of the back link; a league shows its matchday, a group its matches played) |
| 4 | Built: a tie's values on hover, focus or tap, from the ranking's own rules; the points of tied teams are underlined with dots |
| 5 | Built, with games won and lost and their difference where there is room |
| 6, 8, 13 | Dropped, as the table says |
| 7 | Built: every mark in its colour as a bar at the row's edge, several at one end; the line says where the teams go |
| 12, 21 | Built; hovering a team lights its road, a match with an open place the matches around it; the keyboard on a match lights the roads of both its teams. A crest of a team that can still come is a button that shows its name |
| 14 | Built: "Wolny los" at the end of a dashed line, and in the place its loser would have come down to |
| 15 | Nothing to build: a match has one time |
| 16 | Later, as the table says: PDL's season points across divisions; the pages of the divisions have the same numbers |
| 17, 19 | Built; the LAN's four places are shown from the start, a team in its slot as soon as its place is certain |
| 18 | Built, with the roads of the hovered match's teams |
| 20 | Built: WP-09c's `LiveProvider` draws the page again when a result comes; a live score changes by itself |

## Parity

`_parity/tables.db.test.ts` holds every table, meeting, Swiss round and bracket of the four imported tournaments against copies of the old site's code fed with the export. They are equal once the scores the owner corrected in the import are put into the old documents; what those corrections change is written out line by line (PDL three rows; Wiosenna the order and rows of Grupa B, two meetings, one bracket score; Letnia and PDL S2 nothing). 23 deliberate mistakes are each caught, the order and the line of the qualifier's tables among them. A team that is out (Wiosenna's three banned, PDL's one and Letnia's 23 eliminated) keeps its row and results, as published. The LAN qualifier is compared with `old-lan-qualifier.json`, written once by the old view model at `b6d94e9a`.

## Changes of behaviour

- The old navbar's Grupy/Tabela/Dywizje, its list of groups and Playoffs open the new pages; the one-page home has no tables section (the sections after it move up by one).
- `/bracket` answers 404 where the format has no bracket or the organizer hides it (PDL).
- The LAN qualifier's Tabela shows each stage's table while it is played (as the approved prototype does), and the final order alone once every place is certain; the old site had only the final order, "TBD" in every open place. Teams level on series and games share a place there. After the last Swiss round the teams level at the cut share a place whatever their games say, and no line runs through them until the organizer (or a tiebreak match) has decided; then the chosen stand first and the line comes after them. The chart follows the same rule.
- The final order says who goes to the LAN with the line under the last of them, not with a "LAN" badge on each row.
- PDL S2's empty LAN says from which place each team comes ("Rozstawione, 1. miejsce").

## Deviations from the prototype, and why

- **No date of the draw** in the line of stages, and no times on the empty LAN: neither is stored.
- A bracket's sizes are picked from a list and not measured, so at a few windows the names are up to 8 % smaller than the prototype's.
- A name of 20 letters or more never goes below 9 px in a box, 10 in Terminarz and 12 in a table; there it is cut with an ellipsis and carries the whole name as its title.
- In a card without a head three or four crests of teams that can still come stand without the strokes between them, so that they fit beside the date.
- With more than six columns the boxes use the text font for names; the prototype measured each box.
- The number of teams each group sends on and the bracket's size give the rounds in the lines ("Ćwierćfinały", "1/8 finału") before the bracket is drawn; a bracket of unknown shape says "Awans do playoffów".
- A double bracket with a second grand final has the right champion, but the drawing puts both finals in one place; no format makes one today.
- A LAN qualifier without a limit of teams is shown with the twelve it is made for until more sign up.

## Checked

1920×1080, 2560×1440, 3440×1440 and 390 px beside the prototype on PDL S2 and Wiosenna, 1920 on PDL and Letnia; the registration, match day and finished copies; brackets of 8, 16 and 32 teams, single and double, and tables of 4 to 32 teams in the four imported themes, the seed's own pages in its themes; 768, 1024, 1366 and 1536 px for width. Nothing is wider than its page. After the review: brackets of 8, 16 and 32 teams, single and double, and of 4 and 8 with a match for third place, at 1071 sizes from 1024×620 to 3440×1440 each: no crest over a date (17.8 px to spare at the least), nothing cut off at the bottom, nothing wider than the window.

## Measured (production build, Edge)

- A stored page answers in 4 to 6 ms. Compressed HTML: Wiosenna's tables 23 kB, Grupa A 25 kB, its bracket 23 kB; PDL S2's chart 21 kB, its LAN 15 kB; Letnia's bracket 24 kB. First-load script 309 kB with WP-09h's navigation.
- `scripts/measure/filmstrip.ts`, two cold runs on a slow line: first paint 1.16 s (Wiosenna's tables), 1.14 s (its bracket), 1.16 s (PDL S2's chart), 1.04 s (its tables); no layout shift. The semi-bold Oxanium of the tables' heads is preloaded with the bold; before that it came 0.5 s after the paint and moved the numbers by 2 px.
- Edge warns of a preload it did not use on every place of the frame: Next fetches ahead what the rail's links need (Drużyny's style sheet; on PDL S2's Terminarz also the tables' style sheet and their semi-bold Oxanium). The next click uses them. This was put down to the old teams section before; it does not leave with it.
- A page's first render after a change costs 5 SQL statements beside the schedule's 8; none when stored.

## Tests

Full vitest 2898 passed, 8 skipped; flow 1 (seed tournaments) 65 passed, 13 skipped (the phone's tests on a computer, the keys on a phone, the sign-ups), on the final build with WP-09h; its Tabela tests on a phone also with Wiosenna and PDL S2. Typecheck, lint, ratchet and `check:unreachable` clean. On a busy machine a few slow tests of other places run into their own time limit (5 or 30 s); with eight workers all pass.

Not checked: a real phone; the mark on the visitor's own team while signed in; the LAN's page with real LAN matches (only its tests); a score that changes while the page is open (only a live match as the server draws it).

## Questions (nothing waits for them)

1. **The line under a league's division.** PDL's divisions have no marks, so no line says who goes up or down. Recommended: the organizer sets them in the panel (WP-18); nothing is guessed.
2. **Season points of a league (row 16).** Recommended: with Start or the statistics, when a league needs it again.
3. **Letnia's 26 crests** answer 404 in Storage (WP-09c's question 2): every page shows the team's tag in their place, after the failed request (up to 3 s on a cold cache). Recommended: the import clears an address that answers 404.
