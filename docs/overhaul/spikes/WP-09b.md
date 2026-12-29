# WP-09b: the frame of a tournament's public site

Written on 2026-12-22 by Opus, on branch `wp/09b-frame`. The pages that moved out of `(legacy)` (S12's Drużyny and Terminarz) now stand in the frame of `NAVIGATION.md`: the side rail "Pojedyncza 2" on a computer, a plain phone stand-in under 1024 px, the account item, search, the keys and "Mgła" between pages. The old navbar stays only on the old pages. The prototype's shared part was ported (never imported) into `src/features/site`.

## What was built, and where

- **Route groups.** `src/app/[tournamentSlug]/(site)/` holds the frame's `layout.tsx` and the moved `teams/` and `schedule/` (with `git mv`, unchanged; each gets a small `layout.tsx` that keeps the width the old navbar's `<main>` gave it). `(legacy)/layout.tsx` now draws the old navbar through `LegacyChrome` (`src/features/tournaments/legacy.ts`, apart from the feature's index so no page of the frame loads the old navbar's code). The tournament layout keeps the theme, fonts and `TournamentProvider` only.
- **`src/features/site/domain`** (pure, tested): `places.ts` (every address of `NAVIGATION.md` 3, English step names `round-2`, `matchday-3`, `round-1-matchday-3`, `playoffs-2`, `lan`, a day; what Escape goes up to), `navigation.ts` (the rail's words by feature and visitor, Pick'em and Fantasy after Statystyki, then Gra karciana, Moja drużyna, Kącik castera; where each opens by phase; keys; Statystyki's categories), `redirects.ts` (which places are built, `pathNow`: today's page for a place that has none yet, `oldHomeRedirect`, `hrefOf`), `search.ts` (index and matching, Polish letters optional).
- **`src/features/site/components`**: `Rail`, `Account` (sign-in; avatar menu; the inbox), `Phone` (top bar and tab bar), `FolderTabs` and `PageColumn` (the band and the centred column, ≤1440 px before the zoom), `SearchDialog` (loaded on first open), `Keys`, `motion.ts` ("Mgła"), `frame-context.tsx` (current place, visitor, moves, the 2 px line), `site.css`.
- **Per person, after the page shows:** `/api/v1/me/places` (new; PostgreSQL: the visitor's team by captaincy or by linked Steam on a roster, caster role, staff) plus the old `/api/checkAdmin` and `/api/casters?check=1` (Firestore roles, as the old navbar asks). New permission `site.viewOwnPlaces` (signed in, tournament scope).
- **Search index:** `/api/v1/search?tournamentId=` (public, CDN 300 s + 600 s stale), rows from one cached query `site.searchRows` (tags teams, matches, content), words built in `search-source.ts`.
- **The bell's inbox** (polling, list, mute with "Cofnij", Discord settings, test, `inbox:new`) moved unchanged from `NotificationBell.tsx` into `src/features/accounts/components/inbox.tsx`; the old bell and the frame's account item both use it.
- **The stats pages' words** moved to `src/features/stats/domain/pages.ts`; `catalog.ts` adds icons and loaders (so search does not load any page's code).
- **Old home addresses:** `src/middleware.ts` (matcher only `/:slug` with a `view` query) sends `?view=teams[&team=]` to `/teams[?team=]` and `?view=schedule` to `/schedule` (307, relative, `noredirect=1` kept); every other view stays on the home page. A team's address `/teams/<team>` now leads to `/teams?team=<team>`.
- **Route shapes:** the match sheet's slot `@sheet` (`default.tsx` null, intercepting `@sheet/(.)matches/[matchId]`) and `/matches/[matchId]`; both redirect to Terminarz until WP-09c. The player panel's route is `teams/[teamId]/players/[playerId]` under the team (redirects to the team until WP-09e).
- **Boundary:** lint rule `boundaries/no-prototype-imports`: nothing outside `src/app/prototype/navigation` imports it (tested).

## Measured (production build, `build-offline` + `dev-local --start`, Edge through Playwright)

**Positions** (`getBoundingClientRect`, CSS px) on Drużyny and Terminarz of PDL S2, Wiosenna, Letnia, PDL and the four seed tournaments (14 pages per size):

| Window | Rail icons (x, y of each 48 px slot, zoomed) | First folder tab |
|---|---|---|
| 1920×1080 (zoom 1.15) | x 13.8 for all; Start 16.1, Terminarz 95.4, Tabela 157.5, Drużyny 219.6, Statystyki 281.7, next place 343.8, then +62.1; search 945.5, account 1007.6. Identical on every page of a tournament | x 165.9, y 16.1 on every page (the prototype's own measurement); 173.4 since WP-09c, when the room kept for a scrollbar went |
| 3440×1440 (zoom 1.45) | x 17.4; Start 20.3, Terminarz 120.3, Tabela 198.6, Drużyny 276.9, Statystyki 355.2, next 433.5; search 1270.4, account 1348.7 | x 720.7, y 20.3 on every page |
| 390×844 | account x 342, y 3.5 (44×44); tab bar at y 786, 58 px high, items ≥48 px wide; the same on both pages of a tournament | x 16, y 62 |

Hovering Terminarz, Drużyny or search and sampling at 0, 40, 90 and 200 ms gave one icon layout per page: no icon moves in any frame of a hover. No moved page has folder tabs yet (S12's views are unchanged, and Drużyny has none by design), so the first tab was measured by putting the band's exact markup (`PageColumn` + `FolderTabs`) at the top of each page: its place comes from the frame's CSS only.

**A warm move** (rail Terminarz from Drużyny, PDL S2): 75 ms to the new address, no RSC request (prefetched), no request of the frame; the only requests were the schedule's own bold font file and the page's favicon (its metadata). The View Transition ran with scope `page`; with reduced motion none ran. Back restored Drużyny, its mark and the scroll (516 px).

**Search index** (`/api/v1/search`): PDL S2 138 items, 36.4 kB (4.3 kB gzip); Letnia 276 items, 85.3 kB (8.5 kB gzip); seed-liga 200 items, 23.8 kB (2.9 kB gzip); seed-lan 127 items, 15.1 kB (2.2 kB gzip). Statements on a cold cache: 5 (`SEARCH_READS`, tested whatever the size) plus the shell's cached read; 0 warm. Unknown tournament: 404, not cached. `/api/v1/me/places`: at most 5 statements in `readVisitorPlaces` (tested) plus 2 for the access check; never cached.

**Build:** `/[tournamentSlug]/teams` and `/schedule` stay static (○); Next reports 132 kB and 139 kB first-load JS (WP-08 reported 304 kB for teams with the old navbar). Middleware 115 kB.

**Flow 1** (`npm run flow:shell`, seed, phone and desktop): 29 passed, 1 skipped (keys on a phone).

Contact sheets: `docs/overhaul/screens/wp09b-desktop.png` (1920: Drużyny, Terminarz, Wiosenna light, a hovered word, Start's inline logo, search, sign-in, the keys' sheet), `wp09b-wide.png` (3440×1440), `wp09b-phone.png` (390 px). The "PDL" shots show PDL S2: PDL forwards to its newer edition (row 7).

## FEATURES "Start and the frame", rows 7, 9 to 20, 24

| # | Row | State |
|---|---|---|
| 7 | Previous editions; an old edition forwards to the newest (`?noredirect=1` stays) | Forwarding built (the frame keeps `TournamentRedirect`, checked on `/pdl`). The editions menu is Start's links row: WP-10 |
| 9 | Navbar entries | Built as the rail's words (Pick'em, Fantasy, Gra karciana by their switches; Tabela opens the bracket once the organizer shows the playoffs; Admin in the account menu). Nagrody is not a rail word by design (Start's links row: WP-09g, WP-10) |
| 10 | Grupy drop-down | Not in the rail by design; the folder-tab mechanism is built, Tabela's tabs are WP-09d |
| 11 | Navbar styled by the organizer | Font and text colour used by the rail; background, opacity, blur do not apply: question 48 (a) |
| 12 | Two logos | The organizer's logo is Start; its link to the landing page is dropped by design: question 48 (b). The inline logo shows on hover |
| 13 | Sign-in, Discord hidden when off | Built (the account item; the site's Discord switch as the old navbar reads it) |
| 14 | Bell count (9+), 90 s polling, opening marks read | Built: the count on the avatar, the old inbox's polling, Powiadomienia marks read |
| 15 | Mute with "Cofnij", DMs per kind, test, blocked warning | Built (the old panel, reused) |
| 16 | A new notification refreshes duels (`inbox:new`) | Built (the reused polling announces it in the frame) |
| 17 | Avatar menu | Built: Konto, Powiadomienia, Steam (profile, or Połącz Steam), Panel organizatora, Kącik castera, Prywatność, Wyloguj |
| 18 | Toasts | Available in the frame (the root layout's `Toaster`, unchanged) |
| 19 | Card pack finder | Built (`PackFinder` in the frame) |
| 20 | Old `?view=…&group=…&team=…&sv=…` addresses | Built for the places that exist (`teams`, `team`, `schedule`); `group` (WP-09d), `sv`/`stats`/`rankings`/`prep` (WP-09f), `cards` (WP-40), `pickem` (WP-87), `my-team` (WP-17), `start` (WP-10) stay on the home page until their package |
| 24 | Keys and search | Built. Heroes are not in the index (they need the stats dataset: WP-09f); players lead to their team and matches and steps to Terminarz until WP-09c and WP-09e |

Listed for later: Moja drużyna's dot (captain's tasks: WP-17); the live state in the phone's top bar (needs the live endpoint of ADR-16: WP-09c, then WP-09h's navigation).

## Changes of behaviour

- Drużyny and Terminarz show the rail (computer) or the phone stand-in instead of the old navbar and footer; the old pages keep both.
- `/<slug>?view=teams[&team=]` and `?view=schedule` redirect (307) to `/teams` and `/schedule`; `/teams/<team>` leads to `/teams?team=<team>` (was the home page's section).
- Gra karciana and Fantasy follow their switches (question 48 c, d); Moja drużyna opens `/my-team`, Kącik castera `/caster`, Statystyki `?view=stats`, Tabela `?view=groups` or `?view=playoffs`.
- The tournament's inline logo is preloaded only by the old pages; the frame preloads the organizer's mark.
- `/matches/<id>` is now served (redirect to Terminarz) and added to `PLATFORM_PAGES`.

## Deviations from NAVIGATION.md, and why

- No moved page has folder tabs yet (S12's views must stay unchanged); the band was measured with its injected markup.
- **The band is drawn by one component (`PageColumn` with `FolderTabs`), which each tabbed section's layout places, not by the frame's own layout** (section 11 says "one frame component at one fixed place"). The frame's layout cannot know a section's tabs in its server HTML: a layout gets no address, so the tabs would come either after the first paint (a portal, the band jumping in) or through a second parallel slot `@tabs` beside the match sheet's `@sheet`, whose soft-navigation rules (a slot keeps its last page when the new address has none) would make the band stay on pages without tabs. The place is held instead by CSS alone (`.site-col`, `.site-band` in `site.css`) and guarded: `folder-band.test.tsx` keeps a fixture equal to what `PageColumn` renders, and flow 1 puts it on every page of the frame and checks that its first tab and every rail icon stand at the same pixel at 1920×1080, 3440×1440 and 390 px. WP-09c can switch the flow to its real tabs.
- "Mgła" gives up its animation when the new page is not on screen within 150 ms (an unprefetched move): the old page stays usable and the 2 px line shows, instead of a frozen screen.
- The word's close delay is 120 ms, cut to 0 when another icon is hovered, so two words never stand together for long.
- The phone's tab bar scrolls sideways when more than about eight places do not fit at 48 px each.
- Two colours are not the theme's: a live match's mark `#e5534b` (no theme colour means "live"; the live site and the prototype use it), and `#f0edeb` only as the fallback of a light theme's surface when the theme names no background (the surface is now the theme's background with 5 % of its accent).

## After the review (2026-12-22)

| Finding | Fix |
|---|---|
| 1 The 2 px line stayed after a move that kept the path | Moves run `router.push` inside a React transition; the line shows only while it is pending and longer than 150 ms (`frame-context.tsx`). Tested: a team chosen on Drużyny shows no line. |
| 2 The clicked rail word flickered during "Mgła" | The hovered row is held (`data-held`, word shown, no transition) until the View Transition is finished (`motion.ts`, `site.css`). Tested. |
| 3 Escape closed S12's round list and left the page | What is open is read before the page's own handlers (capture), and any Radix menu, open `<dialog>` or `[aria-expanded="true"]` takes the keys; a key the page used is left alone. Digits do nothing while the match dialog is open. Tested. |
| 4 No automated position test | Flow 1 compares every rail icon and the band's first tab on Drużyny and Terminarz at 1920×1080 and 3440×1440 (desktop) and 390 px (phone); the band's fixture is guarded by `folder-band.test.tsx`. Why the band is not in the frame's own layout: above. |
| 5 No feedback on moves to old pages | A click in the rail, the phone's bars or the tabs on any link of the tournament goes through the frame's move, so the line shows while the old page comes. Tested. |
| 6 Arrows lost their scrolling | ← and → call `preventDefault` only when a tab move happens. Tested. |
| 7 Tabs said `replace` but the move pushed | `replace` is gone: a tab move pushes, so Back restores the tab. |
| 8 A legacy slug's `?view=teams` went to the old site's `/teams` | The middleware skips the slugs the old site still serves (`LEGACY_SLUGS_AT_BUILD`, set by `next.config.mjs` only when forwarding is on). Tested. |
| 9 Hard-coded colours | The light surface comes from the theme's background; the live mark stays (listed above). |
| 10 A white strip at the right edge | The window's scrollbar and its kept gutter take the theme's background (`color-scheme`, `scrollbar-color`); the desktop contact sheet was taken again. On the dark themes the strip is gone; on Wiosenna it is the theme's own light background colour (rgb 238, 235, 232), which is lighter than its darkened picture. Gone since WP-09c: no page keeps the room (owner, 2026-12-29). |

After the fixes: flow 1 31 passed, 1 skipped (keys on a phone), the position test included; in Edge a click on the current place and key 3 on Drużyny leave no line, and the clicked word's opacity stays 1 through the whole move.

## Second review pass (2026-12-22)

| Finding | Fix |
|---|---|
| The keys died after search was opened once (its field always said `aria-expanded`) | The field is expanded only while search is open. The keys stop only for a Radix menu, an open `<dialog>`, or a popup (`aria-haspopup`) or combobox that is expanded, never for an accordion or anything inside a closed dialog. S12's round list now says it is a popup (`aria-haspopup`). Tested: open and close search, then a digit moves. |
| Flow 1's match dialog test failed about half the time | A real race in S12's dialog: its `close` event comes a moment after it closed, and a match opened again in that moment was ended by the late event. The event now ends only a dialog still closed, and only its own opening (`MatchDialog.tsx`, `schedule-context.tsx`, tested with a late event). The flow waits for the dialog element to go. `--repeat-each 10`: 20 of 20 passed (phone and desktop). |
| The position guard compared the two pages only | Flow 1 also pins the first tab at 165.9, 16.1 (1920×1080; since WP-09c 173.4) and 720.7, 20.3 (3440×1440), and every rail icon's x and y. |

Flow 1 after this pass: 31 passed, 1 skipped.
