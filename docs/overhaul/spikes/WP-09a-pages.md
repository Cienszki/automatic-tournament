# WP-09a, part 2: teams, team and player addresses, schedule

Written on 2026-12-03 by Opus, on branch `wp/09a-teams-schedule`. Four addresses left the old group: `/<slug>/teams` (its trial view became the old page's look), `/<slug>/schedule`, `/<slug>/teams/<team>` and `/<slug>/teams/<team>/players/<player>`. The first paint (fonts, background, logos) is the other part of WP-09a: [WP-09a.md](WP-09a.md). For the four imported tournaments every field of the new pages was compared with what the old pages showed; every difference has a cause that a test proves (below).

## What was built

| Part | Where |
|---|---|
| Teams page: view, card, order, recent results, places | `src/features/teams/` (the trial view and `src/components/pdl/TeamCard.tsx` are gone) |
| Schedule: rows, the page's content per format, the views, the match dialog | `src/features/schedule/` (new) |
| `GET /api/v1/matches/detail?tournamentId=&matchId=` | `src/app/api/v1/matches/detail/route.ts`, a `defineQueryRoute` |
| Team and player addresses | `src/app/[tournamentSlug]/teams/[teamId]/` and `.../players/[playerId]/` |
| Dates as words, in the tournament's language and zone | `src/platform/format/` (new; WP-29 extends it) |
| A team's logo with its fallback, the page's background light | `src/ui/` (new) |
| The parity test and its ported old code | `src/app/[tournamentSlug]/_parity/` |

**The old schedule components.** `MatchdayCarousel`, `SwissRoundCarousel`, `ChronologicalCarousel` and `ScheduleMatchCard` were used only by the old schedule page (the home page imported three of them and rendered none), so they were replaced by a fresh, smaller implementation and deleted: no second copy of a view is left. `ScheduleSection` and `schedule-model.ts` (home page, WP-10) and `MatchDetailModal` (home page, playoffs, format preview) stay as they were.

**Queries.** All read through `scoped`, return plain JSON, and run the same number of statements whatever the size, asserted in tests:

| Query | Statements | Tags besides the tournament's |
|---|---|---|
| `getTeamList` | 6 | teams, matches, standings |
| `isTeamOf` | 1 | teams (an unknown id is not stored) |
| `getSchedule` | 3 | matches, teams |
| `getMatchDetail` | 6; 1 for a match it does not find | matches, teams, stats (a null is not stored) |

The place on a team card is `standingsPerGroup` of the stats feature, which calls WP-13a's `computeStandings`; its input type was narrowed to the rows it reads, so the teams page loads no games. Recent results are `recentForm` in the teams feature, on `countsForStandings` and `seriesOutcome` of the formats feature.

**The clock.** Nothing that depends on the time is in a stored page. A schedule's HTML holds every match and opens on the first round, matchday or calendar column with something left to play; the browser then applies the old rule (today, or the next match). The Swiss rule never used the clock. The calendar's position at every width is CSS, so the first paint is already in place. Measured layout shift over the whole load: at most 0.002 at 390 px and 0.020 at 1280 px, nearly all of it the navbar's and the font swap.

**Dates** are formatted on the server in the tournament's zone and language and sent as words, so the server and the browser cannot disagree (checked in Edge with the browser's zone set to New York: no hydration error).

**The dialog** is a native `<dialog>`, loaded when the first match is opened (6.3 kB gzipped, no Radix). It shows the card's facts at once and reads the rest from the endpoint (1 to 6 kB of JSON per match, 1.3 kB gzipped for a three-game series). The endpoint's answer is kept by the CDN for a minute (a match can be live) and by the data cache until the match, teams or stats change. A draft, an unknown tournament and a match of another tournament answer the same 404 with `no-store`.

**Redirects.** The team and player addresses answer 307 with a relative `Location` (`/<slug>?view=teams&team=<id>`), `no-store`, after one cached lookup that the team belongs to the tournament; otherwise 404. They are `force-dynamic`, which the recipe's `force-static` is not: a stored redirect would carry `s-maxage` of a year, and WP-10 replaces it. A client-side move gets the redirect inside the payload. With `LEGACY_ORIGIN` set, the target is forwarded to the old site's home page; checked directly and through the stand-in for the community site.

**Routing.** `PLATFORM_PAGES` entries may hold a `[parameter]`, which stands for one id (`[A-Za-z0-9_-]+`: no dot, so `.rsc` and file extensions never belong to it; no slash, so a page below is not moved). `/pdl-s2/teams/<id>/games`, `/pdl-s2/teams/a%20b`, `/pdl-s2/schedule/x` and every page of a slug in `LEGACY_SLUGS` stay forwarded (`rules.test.ts`).

**A tournament that redirects to a newer edition** (PDL S1 to PDL S2). Found on the way: with `force-static` the page's search parameters are empty on the server, so the redirect component rendered its own "moving you" screen into the stored HTML of every page of PDL S1, which then hydrated with React error 418 when opened with `?noredirect=1`, and held no content. `TournamentRedirect` now renders nothing and the page is always in the HTML and mounted once (follow-up F10 of WP-08). A visitor of `/pdl/...` sees the old season's page for a moment before the redirect instead of the spinner.

## Parity with the old pages

`npx vitest run _parity`. The old pages' own mapping, filter, grouping and dialog code is ported (`old-teams.ts`, `old-schedule.ts`, `old-dialog.ts`) and runs on the captured Firestore documents as they are, without the import's adapters. `compare.ts` compares field by field with the new view models on the imported database. `causes.ts` holds the allowed differences; each rule proves its cause from the documents or the owner's corrections, and a difference without a cause fails. It runs on the two fixtures in CI (4 tests) and on the four full captures where they are on disk (8 tests); all 12 pass. Four deliberate mistakes (swapped scores, one kill too many, four players instead of five, the result's time instead of the match's) each fail it.

Compared: 84 teams (name, logo, players and roles in order, Discord name, status badge, group badge, rank, form, order) and 261 matches of the schedules (teams, names, logos, status, score, series length, date, playoff badge, grouping, order), with the dialog of each (series length, penalties, casters, stand-ins, rosters with roles and MMR, games, their length and winner, and every player's name, role, hero, K/D/A, gpm and xpm).

| What | Letnia Batalia | PDL S1 | PDL S2 | Wiosenna Furia |
|---|---|---|---|---|
| teams / matches shown | 26 / 67 | 24 / 84 | 12 / 17 | 22 / 93 |
| differences without a cause | 0 | 0 | 0 | 0 |

### The differences and their causes

**Teams page**

1. **Order.** PDL S1: by division (Elite, Challenger, Adept), then name; the old page shows names only, because its order compares division ids with the words `elite`, `challenger`, `adept` and the ids are generated. Letnia: by name; the old page shows the collection in document-id order. PDL S2 and Wiosenna: the same. Wiosenna's groups have tiers 1 and 2 in the data, but only a league's groups are divisions.
2. **Group badge with the place.** Never shown by the old page (it needs `team.division`, which no team document has). Now: "#2 Elite". In a league it has the division's colour.
3. **Place.** The old number (points, then name) was computed but never visible. The new one is the table's.
4. **Form.** PDL S1 and PDL S2: the same as the stored one for every team. Letnia and Wiosenna: the old site never stored any, so the old cards show none; the new ones are computed.
5. **Roster.** PDL S1, Bociarnia Junior: Przepraszam (Kildren) left the team (owner correction), so four players are listed.

**Schedule**

6. **Scores.** Owner corrections: PDL S1, Elite, matchday 7, 1 April 2026, Team Poland vs Bociarnia, 2:0 → 3:1 (best of five); Wiosenna, Grupa B, 24 June 2026, Chrupek zamknij się vs Adaś, ile za tę Robotę?, 1:2 → 1:1; Wiosenna, Grupa B, 30 June 2026, Puck It! vs Adaś, ile za tę Robotę?, 2:1 → 2:0; Wiosenna, U1C, 14 July 2026, Adaś, ile za tę Robotę? vs Dwa Razy I Do Bazy, 2:1 → 2:0.
7. **Team names.** The old card keeps the name of the day the match was made. Now current: PDL S1 Throw Inc (was Throw Inc Reborn), Bubliny Team (Team Bubliny), PD2IH Junior (PD2IH Team Junior), 20 matches; Letnia Bubliny Team (Team Bubliny), Greatest Dota Team (Dota Greatest Team), Klałn Fiesta (Klaun Fiesta), 7 matches.
8. **Letnia's dates.** All 67 cards: the time the match was played (`dateTime`) instead of when its result was entered; the columns are cut by that time instead of by the default slot. One rule for every tournament now: the match's date, and the result's time only without one.
9. **Order inside a set.** PDL S1 (12 of 21 division columns) and PDL S2 (rounds 1 and 2): by time. The old page kept document-id order (it never sorted league columns, and PDL S2's finished matches lack the `completed_at` it sorts by).
10. **Playoff badge.** Letnia's 24 bracket matches have it now (their documents lack `isPlayoff`). A code is shown only when people use it (`U1A`, `GF`); Letnia's `lb-r1-m3` is not.
11. **On a phone**, the old calendar opened one column too early (it positioned itself for three columns before it knew the width).

**Match dialog**

12. **Letnia's dialogs show games.** The old dialog looked under `tournaments/letnia/`, where there are none, and printed raw stand-in ids. The test compares with the root documents all the same.
13. **Series length.** Owner corrections: PDL S1, Team Poland vs Bociarnia (above), best of five; Letnia, lower bracket round 1, best of three: 7 September 2025, Na Pałę Gaming vs Klałn Fiesta, 2:0; 8 September, Meld z Zaskoczenia vs Sparta Sklejka Orzechowo, 0:2; 10 September, divine 640x480 vs winagrdium leviosaaa, 2:0; 10 September, Psychiatryk vs Skorupiaki, 2:0.
14. **Games.** Owner corrections: the third games of the two Wiosenna group matches of 24 and 30 June above belong to U3A and U2B.
15. **Players the old dialog did not know** ("Nieznany (ID: …)"): PDL S1 Draken, DelgaGOD, Dassem, Breadley, godspell, Icarus Drive; Wiosenna Szwedka, Siusiak12, Demnogonis, TelefraudPL, Potato, Happyman, Miyagi; Letnia Cleam, Delgado, Agressiv. Now named, from a former roster entry, a stand-in request or the player's profile.
16. **Names from the roster** instead of the global Steam profile, as the teams page has them: Wiosenna ICEMAN (Ryuzaki), Thragg (Kez), Shiaua baba mac (Andrzej), I will always wait (Miyagi) and ten that differ in capitals; PDL S2 Dran_ik (dran_ik).
17. **Kildren** for Przepraszam (PDL S1, Kotwica Gaming, 6, 13, 19, 25 and 31 March 2026), with the stand-in lines of the owner's corrections.
18. **Stand-ins from the requests**, not from the copy on the match: PDL S1, Elite, matchday 2, 2 March 2026, Dream Stack vs Chief Industries, 0:2: Dassem; Letnia: 31 matches. Two requests for the same stand-in and player are one line.
19. **MMR.** By account instead of by nickname (Wiosenna, the players of point 16). In 24 player lines of 7 Wiosenna matches (QW 4070 → 4073 and Zabila 1870 → 1866 of Samci Savci, telefraudpl 770 → 873) the roster document wins over the copy on the team, as in the import.
20. **Games without hero data** (Letnia, four games): nothing instead of "Hero 0". Sides and one winner the import placed by the rosters: Letnia, Grupa Afterowa, 22 August 2025, Pora na Przygode vs CINCO PERROS, 0:2, game 2; Grupa Foczek, 25 August 2025, Ja w sprawie pumy vs Kępski Kryształ, 2:0, game 2 (the winner now agrees with the score).
21. **Forfeited games** stand at their number and have no OpenDota link (the old link led to a page that does not exist; the old order put them first).
22. **A stand-in without a Steam id** (Wiosenna, Grupa A, 29 June 2026, HoundGaming vs Gramy Dla Wujka, 1:1: demnogonis) is named in the stand-in list but cannot be tied to a player line, on both sites.

**Both pages**

23. **Dates** read "środa, 1 kwi" and "9–12 lip" (Intl) instead of "środa 1. kwi." and "9 lip – 12 lip" (hand-written patterns, CONVENTIONS section 14), in the tournament's zone instead of the visitor's. The calendar link names a moment in UTC; the old one gave the visitor's local time without a zone.
24. **Content fits its container.** The teams heading follows its container (Wiosenna's ran out of a 390 px screen). A card's padding, logo and name follow the card's width (the old page cut long names off at 1280 px). The last lines leave the form room. The status badge stands beside the group instead of over the name. The dots of a long calendar wrap instead of running under the arrows. The dialog's sides stack on a phone (the old one ran out of it).
25. **Muted text** is the theme's secondary text variable everywhere. Where a theme leaves it unset (PDL S1, Letnia), the old schedule used white at 20 to 40%, now the theme's muted colour: a little brighter.
26. **Animations** are CSS: the cards no longer fade in on load, a round slides in from its side, the tilt and the sheen of a team card stay.
27. A logo that fails to load shows the team's first letter on the schedule too (Letnia: broken images before).

### Only in Firestore today

`fantasyPoints` of a performance is stored but the old dialog does not show it (WP-16). A caster's name, picture and stream come from the user's account; in an import without the owner's private export those accounts are stubs, and a caster without a public name is left out rather than shown wrong. No captured match has a caster or a draft penalty, so those two parts of the dialog are covered by `match-detail.test.ts` and `schedule-view.test.tsx` only, not by the comparison.

## Screenshots

`docs/overhaul/spikes/WP-09a/`, new on the left, dota2inhouse.pl (3 December 2026, PDL S1 with `?noredirect=1`) on the right, Edge, top of the page: `<slug>-teams-<width>`, `<slug>-schedule-<width>`, `dialog-<slug>-<width>`. The differences are the ones above. PDL S2 is a live tournament: the capture is of 13 November, so production is a round further. The rectangle in a full-page screenshot where the background ends is the fixed background layer of the screenshot, on both sites.

## Measured

Local production build, seed and the four imported tournaments, Edge.

**JavaScript of a route** (gzipped, the two layouts and the page, from the build manifest; production's number is the build table in `inventory/PAGES.md` section 3):

| Route | Old | New | of which the page's own |
|---|---|---|---|
| `/teams` | 343 kB | 306 kB | 2 kB |
| `/schedule` | 357 kB | 313 kB | 9 kB, plus 6 kB when a match is opened |
| `/teams/[teamId]`, player | 243 kB, and a full-screen loader | 305 kB if rendered; the address answers 307 without a page | 0.5 kB (Next's own) |

Next's own table prints 305 and 134 kB for the first two: it leaves the tournament layout's chunks out of the schedule's number. The layouts are 304 kB of every number above (WP-11's budget).

**Response** (second request, `x-nextjs-cache: HIT`, `Cache-Control: s-maxage=31536000`):

| Page | HTML | gzipped | client navigation |
|---|---|---|---|
| `/pdl-s2/teams` | 260 kB | 23.4 kB | 134 kB |
| `/wiosenna/teams` | 456 kB | 31.9 kB | 233 kB |
| `/pdl-s2/schedule` | 119 kB | 18.2 kB | 34 kB |
| `/pdl/schedule` | 374 kB | 37.2 kB | 52 kB |
| `/wiosenna/schedule` | 416 kB | 33.3 kB | 55 kB |

The teams page is server components, so its icons and classes were in the payload twice; compressed it is 23 to 32 kB. Since then (first paint, [WP-09a.md](WP-09a.md)) the icons are drawn once per page and the roster's styles are in the style sheet: Wiosenna's teams page is 318 kB (30 kB gzipped) and its payload 160 kB (16.5 kB gzipped), pdl-s2's 188 and 96 kB, pixel-identical. Rendering the cards on the client from their data would cut the payload further for about 3 kB of JavaScript; not done, the default is server components. Team logos now come as small copies (there too).

**Flow 1** (`npm run flow:shell`): 24 of 24 on the seed at 390 and 1280 px; also run on Wiosenna, Letnia and PDL S2. It checks on both pages: content in the first HTML and the open round without JavaScript, `s-maxage`, no Firestore request, no hydration error, no loading screen, nothing wider than its box, the dialog with its games, the 404s, and the team and player addresses. No Firestore request on any page; 40 to 66 requests per cold view in all, logos included.

## For the owner

- The captain's Discord name is shown on the teams page, as on the old one. The schema's comment calls the column private, "for admins". Recommended: keep showing it for now and give the organizer a switch with WP-18, and correct the comment.
- MMR of players and stand-ins is shown in the match dialog, as on the old one.

## For WP-10

- The home page's schedule section can use `getSchedule` and `buildSchedule`; its own model (`src/components/schedule/schedule-model.ts`) and `MatchDetailModal` go when it does, with `getMatchPlayersData`.
- `teamSectionHref` (`src/app/[tournamentSlug]/teams/team-address.ts`) is the one place that decides where a team's address leads.
- `HomeViewRedirect` is still used by `/stats` and `/rankings`.
