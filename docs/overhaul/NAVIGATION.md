# The navigation of a tournament's public site

Written on 2026-12-21 (S12d, Opus) from the owner's choice. **This file is the design of the public site's navigation for the real build.** It says what is always on screen, every place and its address, how a visitor moves, the phone, the keys, the states and the motion. It also lists what the prototype got wrong. The packages that build the real pages (`ROADMAP.md` WP-09b to WP-09g, WP-10, WP-86) are judged against it.

Sources, in the order they win when two disagree:

1. **The owner's choice of 2026-12-21:** prototype v10 "Klasyka z boku" as it stands after S12p (side navigation "Pojedyncza 2", "Pasy" on Drużyny, "Plakat" on Terminarz, "Typografia" on Start, folder tabs), the page transition "Mgła", the team change "Herb", Wiosenna's Terminarz (since 2026-12-28 by weeks, section 9), and Pick'em and Fantasy as their own places in the side navigation when switched on.
2. `prototypes/navigation/CLASSIC.md`, sections "Decision" and "Round 7" (and the rules of rounds 2 to 6 that they keep).
3. The prototype at `/prototype/navigation` (`src/app/prototype/navigation`). It shows the navigation and the look. **It never sets a page's scope:** what a page does is its rows in `inventory/FEATURES.md`, decided by the owner when the page is built (owner, 2026-12-21).
4. `SCREENS.md` for how the live screens look today.

`START-REVIEW.md` holds proposals, not decisions. Its points that CLASSIC took over are in here; the rest are ideas for the Start package.

## 1. The rules that hold everywhere

These are the owner's rules from `BRIEF.md` and CLASSIC. Every package and every review checks them.

- **The organizer owns the look:** fonts, colours, logos, hero media and the description. A page never picks a typeface and never designs for one tournament's files. The accent may be any colour, so a winner is marked by the theme's mark colour and a loser is greyed; never green or red for win or loss.
- **Nothing in the navigation that the page already shows.** No rounds, teams, groups or stats categories in the side navigation. The pages carry their own selectors.
- **The navigation has no background and no dividers.** Its icons and words stand on the page.
- **Icons never move.** An icon is at the same place at rest, on hover and in every frame between them. The same holds for the search icon and the account.
- **The selectors never move by a pixel** between the pages and the tabs of a page (the first tab at x 173.4, y 16.1 at 1920×1080). The one exception is the scrollbar: no page keeps room for one it does not have (owner, 2026-12-29), so a page that scrolls stands half a bar further left.
- **No box inside a box, each fact once, no explanatory text, no decorative numbering,** sentence case, "drużyna", plurals through ICU, Dota terms in English, addresses in English.
- **No loading screens.** A move shows the new page at once. At most a 2 px line along the top edge if something takes longer than 150 ms.
- **Target screens:** 1920×1080, 2560×1440 and 3440×1440 (most visitors are gamers), and phones (checked at 390 px). 1366×768 is rare. Above 1900 px the page is drawn larger with CSS `zoom`, as the live site does.

## 2. What is always on screen (computer, from 1024 px)

### The side navigation ("Pojedyncza 2")

A column on the left, 72 px wide, with no background. From the top:

| Item | At rest | On hover | Shown when |
|---|---|---|---|
| Start | the organizer's logo; a trophy when there is none | the tournament's inline logo in its place, or the tournament's name in the rail's display type; the whole opened logo is the link | always |
| Terminarz | icon (calendar) | its word, in place of the icon | always |
| Tabela, or Drabinka | icon (ordered list), or a bracket | its word | always; Drabinka where it opens a bracket (section 15, WP-95) |
| Drużyny | icon (shield) | its word | always |
| Statystyki | icon (bar chart) | its word | always |
| Pick'em | icon (target) | its word | the organizer switched Pick'em on (owner, 2026-12-21) |
| Fantasy | icon (sparkles) | its word | the organizer switched the Fantasy game on (owner, 2026-12-21) |
| Gra karciana | icon (stacked cards) | its word | the card game is on |
| Moja drużyna | icon (people), with a dot while a task is open | its word | the visitor is a member of a team of this tournament |
| Kącik castera | icon (microphone) | its word | the visitor is a caster of this tournament |
| The sponsor | the sponsor's own mark, above search at the bottom; opens the sponsor's page | its name | the organizer set a sponsor (owner, 2026-12-31) |
| Search | icon (magnifier), at the bottom | | always |
| Account | the avatar, or the sign-in icon for a guest; the notification dot sits on it | | always |

- **Only the hovered icon turns into its word** ("Pojedyncza"): the word appears where the icon was, from the icon's left edge, in the rail's display type. The column never opens and nothing covers the page. It happens at once (any animation at most about 120 ms); a short close delay of up to 150 ms forgives a slipping pointer.
- **Sizes:** 24 px icons in 48 px slots, 12 px from the left edge.
- **The current place:** its icon is filled in the accent colour, and one accent bar at the screen's edge beside it slides to the new place when the place changes. Start's logo gets the bar too. No fill behind the item.
- **Order** is fixed as in the table. The places that appear for some visitors only (Pick'em, Fantasy, Gra karciana, Moja drużyna, Kącik castera) come after Statystyki, so no word that every visitor sees ever moves.
- **No live element in the rail** (Round 5). On every page except Start the live state lives in the page: Terminarz's live rows, the match sheet. See section 7 for the phone.
- **Pick'em and Fantasy are places of their own** (owner, 2026-12-21). Statystyki's "Zagraj" tabs may still list them, as links that open their own pages (the rail then marks Pick'em or Fantasy, not Statystyki).

### The page column and the folder tabs

- Pages that have a selector (Terminarz, Tabela, Statystyki) stand in **one centred page column**, at most 1440 px wide before the large-window zoom. The frame draws their **folder tabs** at the top left of that column, at one fixed place, so moving between those pages and their tabs moves the tabs by 0 px.
- **The folder tabs** follow side navigation 12 "Zakładki", laid flat: a line across the page under the tabs; the tabs stand on it, outlined and a little darker than the page; the current tab is open at the bottom so it runs into the page, with an accent edge on top. No panel and no grey fill under the content. Many tabs scroll in one row with a soft edge on the side that has more; the wheel scrolls them; the current tab is brought into view only when it is out of view. A new group of tabs (Swiss rounds, then the playoffs) starts after a gap with a short hairline. No captions: every label says what it is ("Runda 2", "Finały LAN", "wt 14 cze").
- **Statystyki has two rows:** its categories, then the current category's pages, a size smaller. Every category has at least two pages, so the second row never comes and goes.
- **Light themes:** inactive tabs are a faint wash of the text colour, not grey boxes.
- **Drużyny has no folder tabs.** Its selector is "Pasy" (section 4).

## 3. Every place and its address

Addresses are under `/<slug>` (or the organizer's own domain later, WP-26). They are in English. Every choice a visitor makes lives in the address, so Back restores it and a shared link opens it.

| Place | Address | Its word in the rail | Escape goes to |
|---|---|---|---|
| Start | `/<slug>` | Start (the logo) | nothing |
| Terminarz | `/<slug>/schedule` opens the current step; `/<slug>/schedule/<step>` a step | Terminarz | Start |
| A match | `/<slug>/matches/<match>` | Terminarz (or the page it was opened from) | the page under the sheet |
| Tabela | `/<slug>/tables` (every group side by side; "Dywizje" or "Tabela" by format) | Tabela | Start |
| A group | `/<slug>/tables/<group>` (its table and "Kto z kim") | Tabela | Tabela |
| Playoffs | `/<slug>/bracket` | Tabela | Tabela |
| Swiss, LAN qualifier | `/<slug>/swiss`, `/<slug>/lan` | Tabela | Tabela |
| Drużyny | `/<slug>/teams` | Drużyny | Start |
| A team | `/<slug>/teams/<team>` | Drużyny | Drużyny |
| A player | `/<slug>/teams/<team>/players/<player>` | Drużyny | the team |
| Statystyki | `/<slug>/stats` (Przegląd) | Statystyki | Start |
| A stats page | `/<slug>/stats/<page>` (`records`, `leaders`, `heroes`, `rankings`… as in the prototype's `STATS_PATHS`) | Statystyki | Statystyki |
| Przygotowanie do meczu | `/<slug>/prep`, `/<slug>/prep/<team>/<team>` (a page of its own, section 15) | Statystyki | Statystyki |
| Pick'em | `/<slug>/pickem` | Pick'em | Start |
| Fantasy | `/<slug>/fantasy` | Fantasy | Start |
| Gra karciana | `/<slug>/cards`, `/<slug>/cards/game`; a duel `/<slug>/cards/duel/<id>` | Gra karciana | Start |
| Moja drużyna | `/<slug>/my-team` | Moja drużyna | Start |
| Kącik castera | `/<slug>/caster` (`?match=` opens a match) | Kącik castera | Start |
| Regulamin | `/<slug>/rules`, `/<slug>/rules/<section>` | none (Start's links row) | Start |
| Nagrody | `/<slug>/prizes`, only where prizes are on | none (Start's links row) | Start |
| Prywatność | `/<slug>/privacy` | none (account and sign-in menus) | Start |
| Account | `/<slug>/account`, `/<slug>/account/<tab>` | none (the avatar) | Start |
| Organizer's panel | `/<slug>/admin` | none (account menu) | |

- **Where a word opens changes with the season; the words never do.** Tabela opens the bracket once the playoffs have started, a LAN qualifier's Swiss view and later its LAN view, and otherwise the tables. Terminarz opens the step with the next or live match. Drużyny opens a team at once: the server draws the first team; for a member of a team the rail's link points at `/teams/<own team>`.
- **A Terminarz step** is named in English: `round-2`, `matchday-3` (`round-1-matchday-3` in a league with two legs), `playoffs` or `playoffs-2` for the playoff rounds, `lan`, and a day as `2026-06-22` (Wiosenna). The prototype's keys (`r2`, `k3`, `p1`) are not copied.
- **A match's address** is readable and stable (section 14 (e)). Bracket addresses carry no codes (the prototype's `/matches/playoffs-sf1` is wrong).
- **Old addresses keep working** with a redirect: `?view=…&group=…&team=…&sv=…` of the old home page, `/groups`, `/divisions`, `/divisions/<id>`, `/playoffs`, `/stats`'s old sections, `/rankings`, `/teams/<team>` through `teamSectionHref`, `/karty`, `/konto`, `/my-team`, the old day addresses of Wiosenna's Terminarz. One function decides each (WP-09a started this with `teamSectionHref`).
- **Unknown or switched-off places** answer 404: `/pickem` without Pick'em, `/prizes` without prizes, a team that is not in the tournament.
- **No pages of their own:** search (an overlay, section 5), sign-in (from the account item), notifications (a panel from the account item; their settings are an account tab), other editions (a menu in Start's links row). The prototype has places for them only because it fakes them.

## 4. How a visitor moves, and depth

- **Between places:** the rail, the keys 1 to n, Start's blocks (each a door into its place), links inside pages. A move swaps the page and keeps the rail and the tabs still (section 8).
- **Inside a place:** the folder tabs (Terminarz's steps, Tabela's views, Statystyki's categories and pages), ← and → for the neighbours (steps, groups, stats pages, teams).
- **Drużyny, "Pasy":** the band is the selector, one slanted stripe per team in its crest's colour with its name along it (the tag and a small crest when many teams make stripes narrow, never under 26 px). The chosen stripe widens into the team's header in the live site's look (dark base, the crest's colours as a glow, a large faded crest; name, tag, record, games, win %, captain with copy, fantasy points). Under it Skład, Mecze (the next match is its first row) and Styl gry side by side, stacked on a phone. The team changes with **"Herb"** (owner, 2026-12-21).
- **A player** opens as a panel inside the team page, the team still visible, with its own address. Escape closes it.
- **A match** opens as a sheet over the page it was opened from (Terminarz, a team, a bracket, Start), with its own address. Escape or Back closes it and leaves the visitor exactly where they were. A shared match link opens the sheet over its step of Terminarz. The sheet starts below the folder tabs (section 14 (c)).
- **A stats page** is a full page under its category's tabs; ← and → walk the pages in the categories' order.
- **Back** restores the scroll position, the tab and the step.

## 5. Search and keys

- **Search** (the rail's magnifier, `/` or Ctrl+K): one field over the page. Teams, players, heroes, matches ("Statek Bociarnia"), steps and days, stats pages, rules sections; results grouped, keyboard first, Polish letters optional. The real build serves a small per-tournament search index from a cached route, loaded the first time search opens; the prototype searches the whole season in memory, which the real pages do not have.
- **Keys:** `0` Start when the organizer has an inline logo (else `1` is Start), then `1` to `n` the rail's places in order; `/` and Ctrl+K search; ← and → neighbours; Escape up or closes; `?` lists the keys. Keys are ignored while typing in a field.

## 6. Pages, briefly (each package has the details)

The look of every page is the prototype's after Round 7; what each page does is its rows in `inventory/FEATURES.md`.

- **Start:** as approved in section 15 (S17). **It teases every place in the rail** (owner, 2026-12-21).
- **Terminarz ("Plakat"):** a step as a centred fixtures poster sized to the window, the steps as folder tabs. The title says what the tab does not (a round's dates; a day's stage). Each match carries its day, its group or plain-Polish playoff stage and its Bo; a live row is the loudest (live band, "Na żywo · gra 2", the score, "Oglądaj"). Before the draw: the season's calendar. **Wiosenna and every MMR-limited tournament:** section 9.
- **Tabela:** standings tables (place, crest, whole name, M, Bilans, +/−, Gry, Pkt; the line of who goes on from the organizer's marks), every group side by side, a group's page with "Kto z kim", the Swiss chart, the LAN qualifier stage by stage, brackets left to right with plain names and no codes. Before the draw: the format with empty tables.
- **Drużyny:** "Pasy" and "Herb" (section 4). During sign-ups the teams signed up so far, with the places taken.
- **Statystyki:** Przegląd as an open hub that fills the window and lures visitors into more pages (its repeated items stay, Round 7), **without the prototype's "Zagraj" block** (as approved in section 15, S17); the pages approved in section 15, without Zaawansowane and Wyścig (owner, 2026-12-31); Rankingi. Przygotowanie do meczu is a page of its own, outside the tabs. During sign-ups the previous edition's leaders and the all-time records.
- **Pick'em, Fantasy:** remade from scratch as whole systems (owner, 2026-12-21; WP-87, WP-88). The prototype's pages are a starting point for their design only.
- **Gra karciana:** brings its own full-window frame (WP-40 moves today's game).
- **Moja drużyna:** the team's desk: the captain's tasks with deadlines, the next match or round, the line-up, availability, results (WP-17 builds it with the captain's commands).
- **Kącik castera:** a page in the frame (WP-38 moves version 1).

## 7. The phone (under 1024 px, and touch screens of any width)

**The phone gets its own navigation, made for fingers** (owner, 2026-12-21: "on the phone we can use totally different navigation, made bespoke for phones, as using fingers to click requires different solutions"). It does not have to copy the computer's rail or the prototype's bars, and the owner is not sure about floating elements, so **nothing floats over the content** unless the owner picks a version that does. WP-89 built five phone navigations as prototypes. **The owner's choice (2026-12-29): "Arkusz"** (`&phone=2`, the prototype's default; `_designs/v10-klasyka-z-boku/phone/`): one bar at the bottom whose button opens a sheet with every place. It replaces "Obecny", the choice of 2026-12-28; the owner confirmed Arkusz the same evening. On a match day the live match has a place that covers nothing. The other versions stay reachable by `&phone=N`. WP-09b's phone stand-in has the older layout; WP-09h replaces it. What holds:

- The places, their order and their addresses are the same as on a computer (sections 2 and 3); only how they are reached differs.
- Every target is at least 44 px and the places most used sit within the thumb's reach; up to nine places must fit.
- The live state of a match day has a place that covers nothing.
- The pages keep their narrow forms (the poster, the tables, the team page), chosen by container queries so the first paint is right; a match is a bottom sheet that is dragged down to close; on a team page a sideways swipe goes to the next team.
- The folder tabs above Terminarz, Tabela and Statystyki stay unless the chosen phone navigation replaces them.

## 8. Motion

- **Page change: "Mgła"** (owner, 2026-12-21): a cross-fade through a blur, 250 to 450 ms, with its smaller version for a change of tab on the same page. The rail and the tabs never move. Reduced motion: instant.
- **Team change on Drużyny: "Herb"** (owner, 2026-12-21; the prototype's `swap=crest`).
- **The rail:** the hovered icon turns into its word at once; the current place's accent bar slides to the new place.
- **The match sheet** rises from the row that opened it; numbers count up only the first time.
- Only `transform` and `opacity` animate on the page itself; a blur is allowed inside a View Transition's snapshots only, where it costs no layout. Nothing bounces. A move never waits for data before it starts: the next page is prefetched (section 11).

## 9. Wiosenna's Terminarz: weeks, and the days inside them

**Changed by the owner on 2026-12-28 (S14).** The earlier design (days as tabs grouped by month, several day columns side by side) is dropped before it was drawn. It applies to every MMR-limited tournament (format `mmr-limited`).

**How these tournaments are scheduled (owner):** the admin sets only a deadline; the captains agree on the time of each match, and only then does it appear in Terminarz. So the calendar is very irregular: some days have many matches, then there may be none for three days. Tournaments mostly take 1 to 1.5 months, so grouping by months is pointless. The live site's three columns, with the next match day in the middle one, make sense but are not polished. In the data, Wiosenna has 1 to 5 matches on a match day and gaps of up to four days, over 60 days.

**The design in the prototype, "Strony" (the owner's pick of five, 2026-12-30: "closest to what i like"; approved 2026-12-29):**

- **A tab is a page of whole days** ("22–24 cze"). A page is a week, Monday to Sunday; a week with more than 11 matches is split into the fewest pages, as even as possible. So a new time changes only its own week's pages. A week without matches has no tab. It opens on the page of the live or next match.
- **Inside a page, the days stand one under another**, each under its date, with its matches as the poster's rows.
- The format (Bo) stands by a match only when it differs from the stage's usual one.
- **Phone:** the same days one under another.

**In every tournament (owner, 2026-12-30):** a match without a time is shown neither in Terminarz nor on a team's page. A round whose matches all wait for a time keeps its tab, with one line: "Terminy nie są jeszcze ustalone".

## 10. States

- **Season phases:** sign-ups, the draw, the stage (Swiss, groups, league), the playoffs or LAN, finished. During sign-ups no page is empty: Terminarz shows the season's calendar, Tabela the format, Drużyny the teams signed up so far, Statystyki the previous edition and the all-time records (Letnia, the first edition, keeps its empty note).
- **A match day:** live matches are the loudest thing on Terminarz, on Start's moment and on the phone's live element. Live scores update by polling a short-cached live endpoint while a match is live or about to start (ADR-16), not by reloading the page.
- **Who is looking:** a guest; a signed-in visitor; a player or a captain (Moja drużyna, the team's own row marked); a caster (Kącik castera, "Castuj" on open matches); the organizer (the panel in the account menu).
- **Switched on or off by the organizer:** Pick'em, Fantasy, the card game, prizes, the trailer, other editions, Discord sign-in. Off leaves no trace: no word, no link, a 404 at the address.
- **Time-dependent text is never stored in the HTML.** Pages are static per tournament and rebuilt when the data changes; a countdown, "za 2 dni", "dziś" or "na żywo" is computed in the browser from the server's data and the clock. The server draws a stable fallback (the date) so the first paint does not jump.

## 11. How the real build is made

The prototype loads the whole tournament once into the browser and draws every place from memory. The real pages do not: each place is its own server-rendered, static page with only its own data, and the move between them is fast because the pages are prefetched and served from the cache (a warm page answers in about 30 ms, S7).

- **The frame is a layout.** A route group (recommended `src/app/[tournamentSlug]/(site)/`) holds the frame's layout: the rail, the phone bars, the tab band's place, search and the account. A layout stays mounted across moves, so the rail never re-renders or moves. The old navbar (`TournamentChrome`) moves into `(legacy)/layout.tsx` and leaves with the last legacy page.
- **The tabs** are drawn by one frame component at one fixed place; each section's layout (`schedule/layout.tsx`, `tables/layout.tsx`, `stats/layout.tsx`) tells it which tabs to show.
- **The match sheet** is a parallel route with an intercepting route: opened from any page it is a sheet over that page; opened from a link it is the sheet over its step of Terminarz, drawn on the server.
- **The player panel** is a nested route under the team's page.
- **Moves** are Next's client navigation. A link's page is fetched when the visitor reaches for it (points at it, touches it, focuses it), not when the link comes into sight (WP-11, `use-reach.ts`): in sight, each view brought up to 285 kB of pages that were mostly never opened. "Mgła" runs as a View Transition around the move.
- **Per-person data** (Moja drużyna's dot, the account, the notification count, "your team" marks) loads after the page is shown, as WP-08 does for the bell.
- **Every page follows WP-08's recipe** (`spikes/WP-08.md`, "What this means for WP-09 and WP-10"): out of `(legacy)` with `git mv`, `PLATFORM_PAGES` and a case in `rules.test.ts`, `NEW_INSIDE_OLD`, `force-static` with `loadShell` and `setRequestLocale`, its own message namespaces only, cached queries with a statement ceiling, the tournament only through `platform/tenancy`, any write through `defineCommand`. Every new page and API route gets its entry in `scripts/tools/entries.mjs`.
- **Every string** goes through the message catalogue (six languages later, WP-29); the prototype's `pl.ts` is the Polish copy to start from.

**What the prototype's shared part becomes.** Ported (copied with its tests and adapted to server data), never imported, so the prototype can be deleted later:

| Prototype | Becomes | Package |
|---|---|---|
| `_shared/places.ts` (places, `parentOf`, `sectionOf`, `depthOf`) | `src/features/site/domain/places.ts`: the one place that builds every address and knows what Escape goes up to and which rail item is current; the old-address redirects beside it | WP-09b |
| `v9-klasyka/model.ts`, `navigation.tsx` (which words a visitor sees, where each opens by phase, Statystyki's categories) | `src/features/site/domain/navigation.ts`, pure, with the Pick'em and Fantasy places added | WP-09b |
| the rail, the phone bars, `FolderTabs`, `Selectors.tsx`, `motion.ts`, `Search.tsx` | `src/features/site/components/` (the frame) | WP-09b |
| `season/search.ts` | the search index, built on the server per tournament | WP-09b |
| `season/units.ts` | merged into `src/features/schedule/domain` (one way to cut a schedule into steps, with Wiosenna's days) | WP-09c |
| `season/rounds.ts` and `season/bracket.ts` (each names playoff rounds) | one naming of rounds and one bracket layout in `src/features/formats/domain` | WP-09c and WP-09d (the first to land writes it, the second uses it) |
| `season/tables.ts`, `SwissChart.tsx`, `pieces/GroupTable.tsx` | `src/features/formats` on WP-13a's `computeStandings` | WP-09d |
| `pasy.ts`, `TeamStripes.tsx`, `pieces/team.tsx` | `src/features/teams/components` | WP-09e |
| `StatsHub.tsx`, `season/numbers.ts`, `startRecords.ts` | `src/features/stats` on `getCachedDataset` and `computeTournament` | WP-09f, WP-10 |
| `stages.ts` (Etap turnieju), `moment/model.ts` (what now?) | `src/features/tournaments/domain`; the moment is computed in the browser from server data and the clock | WP-10 |
| `tasks.ts` (a captain's tasks) | `src/features/teams/domain` | WP-17 |
| `season/time.ts` (time, weekday and date in words) | `src/platform/format` | the first package that needs it |
| `season/cut.ts`, `world.ts`, `season.ts` (the season at a moment) | the rules of the development tool for seeing every moment on real data; not used by real pages | WP-86 |
| `fixtures/*` (invented moments, personas, live kills, endings), `picker.tsx`, `cq-script.ts` | nothing: prototype only | |

## 12. What the prototype got wrong, which the real build must not copy

- **Pages rebuilt on fake data,** which lost much of what the live site does (`inventory/FEATURES.md`, "The pattern"): actions of captains, casters and analysts, and small facts such as tie-break scores, form in tables, casters in Terminarz, OpenDota links, smurfs, draft penalties, the Google Calendar link. The real build ports the live behaviour (the parity method of WP-09a) and builds every row the owner keeps.
- **The whole tournament loaded into the browser at once,** and the card wall built from every game on first open. Each real page carries only its own data; the card game's data is prepared ahead (WP-40).
- **Invented data:** the moments, who is looking, live kills, the invented ends of PDL S2 and PDL S1. Never in a real page.
- **Wiosenna's Terminarz in columns of five matches.** Wrong brief; section 9.
- **Pick'em and Fantasy under Statystyki › Zagraj.** They are rail places (section 2).
- **Codes in addresses** (`/matches/playoffs-sf1`) and Polish-letter step keys (`r2`, `k3`).
- **Two namings of playoff rounds** (`season/rounds.ts` and `season/bracket.ts`). One in the real build.
- **Container queries by a script** that rewrites style sheets before the first paint (`cq-script.ts`). The real build uses CSS container queries.
- **Faked services:** sign-in, the bell's settings, the rules assistant (a keyword match instead of the live AI), picks kept in the browser, caster actions kept locally.
- **The phone's bars:** the floating live pill covers content and the tab bar's avatar overlaps a label. The owner chose Arkusz instead (section 7).
- **A flag crest** (Team Poland) shows a pale rectangle as its watermark in the team header, as on the live site.
- **Brackets sized for one look.** The LAN bracket before its teams are known, zoomed up to 2.6×, has four heavy empty boxes. Sizes depend on the organizer's settings (fonts, colours, the number of teams), so every bracket must fit its pane with any theme. For PDL S2 the live site's LAN bracket "works great and looks fantastic" (owner, 2026-12-21): it is the reference there.
- **The version picker** (bottom right) is a prototype tool, not part of the site.

## 13. Seeing every moment of a season on real data

The owner wants to see the real pages at every moment of a season on real database data (2026-12-21). What exists:

- **The seed** (`npm run db:seed -- --phase <tournament>=<phase>`): four made-up tournaments (`seed-liga` league with divisions, `seed-grupy` groups with playoffs, `seed-swiss`, `seed-lan` LAN qualifier) in the phases `registration`, `mid-season`, `playoffs` (groups only) and `finished`, with times shifted so that "now" falls in the phase.
- **The four imported tournaments** (Letnia, PDL, PDL S2, Wiosenna) in the local database (`scripts/db/dev-local.ts`), all finished or nearly finished.

What they lack:

- **The draw:** sign-ups closed, groups not drawn.
- **A match day with a match in progress:** a match with status `live`, a game won and the next under way, and other matches of the day before and after it.
- **The facts the rows need:** a proposed new time ("Zmiana terminu"), an undated match with its deadline, a stand-in (requested, approved, per game), tiebreak, showmatch, rematch, replayed and walkover matches, casters on a match, draft penalties, sign-ups full, a LAN bracket before its teams are known, prizes on and off, Pick'em, Fantasy and the card game on, a previous edition.
- **An MMR-limited tournament** in the seed (only the imported Wiosenna has that format).
- **The real tournaments at earlier moments:** the imported data is the end of each season.
- **Who is looking:** signing in locally as a captain, a player, a caster or the organizer of a seeded or imported tournament.

**The plan: WP-86, "Season moments on real data", a development tool.** The prototype's season code (`_shared/season/cut.ts`, `world.ts`, `season.ts`) already knows how to cut a tournament's whole story at a moment without knowing the future. Its rules become the core of a script that writes that cut into the local (or staging) database, so that real pages show the moment as if it were now:

- `npm run db:moment -- --tournament wiosenna --at matchday` (or `registration`, `draw`, `stage`, `playoffs`, `finished`, or a date) copies an imported or seeded tournament to a new slug (`wiosenna-matchday`), removes what happened after the moment (results, games, later sign-ups, an undrawn draw), marks the match being played as live with its games so far, and shifts every time so the moment is now.
- The seed gains the missing phases and facts (`draw`, `matchday`, an MMR-limited tournament, and the facts listed above), each as a seed option, so tests use them too.
- Signing in locally as a seeded person, with the Firebase Auth emulator or the mechanism WP-03 provides (the implementer checks which).
- Never against production: it uses the seed's target checks (`assertMaySeed`).
- The prototype keeps its own season code; the tool ports the rules with their tests, it does not import the prototype.

**Built in S13 (2026-12-22):** `npm run db:moment` (`scripts/moments`, `docs/DEV_SETUP.md`), the seed's `draw` and `matchday` phases, `seed-mmr` and the facts above as seed options. Still missing: a game in progress (WP-13b) and signing in locally as a person (WP-38). Every page package checks its page at every moment with this tool, and its review looks at the same moments (sign-ups, draw, stage, a match day with a live match, playoffs, finished) on the four imported tournaments and the seed.

## 14. The owner's answers to question 47 (2026-12-21)

- **(a) Pick'em and Fantasy:** their own places in the rail, after Statystyki and before Gra karciana (icons "target" and "sparkles"); Statystyki's "Zagraj" tabs may also list them as links to their pages. The "Zagraj" block leaves Przegląd to make room for more important things.
- **(b) The phone:** its own navigation, made for fingers, chosen from prototypes (WP-89); nothing floating over the content unless the owner picks it (section 7).
- **(c) Sizes:** they depend on the organizer's settings, so every screen must be ready for different fonts, colours and team counts. PDL S2's LAN bracket as on the live site. The match sheet stays below the folder tabs (not objected to).
- **(d) Wiosenna's Terminarz:** as section 9; built in WP-09c and judged on the real page.
- **(e) A match's address:** `/<slug>/matches/<team-a>-vs-<team-b>` (`-2` for a second meeting), fixed when the match is created; an open bracket slot by its round in English (`semifinal-1`, `final`); an additive `slug` column on matches.

## 15. Approved designs

A page is built for real only after its design is approved here (owner, 2026-12-21; `PROMPTS.md`, "Design first, then build"). The design rounds S14 (WP-90) and S17 (WP-91) add an entry per page when the owner writes "approved": the prototype address and picker state, the date, each kept row of `inventory/FEATURES.md` and how it is shown, and the screenshots' paths. Already settled without a new round: the frame on a computer (rounds 1 to 7, sections 2 to 5 and 8).

**Approved by the owner on 2026-12-29 (S14).** Picker state for all: design 10, every variant at its default. Addresses are under `/prototype/navigation`, screenshots in `prototypes/navigation/approved/`. The rows are those of `inventory/FEATURES.md`; the owner left them all to the session's suggestions.

| Page | Address (`?v=10&t=…&s=…`) | How its rows are shown | Screenshots |
|---|---|---|---|
| Terminarz | `/schedule`, `t=pdl-s2`, `t=wiosenna`, `t=pdl` | Rounds or matchdays as folder tabs over a poster of matches; where captains set the times, pages of whole days (section 9); marks for live, next, stand-in, new time, casters and replays | `terminarz-pdl-s2`, `terminarz-wiosenna` |
| Match window | `/matches/<slug>` | Before: line-ups by role, MMR, stand-ins, last results. During and after: the games side by side with kills, MVP, bans, K/D/A, tower damage and net worth. Arrows follow time | `mecz-przed`, `mecz-po` |
| Tabela and Drabinka | `/swiss`, `/table`, `/bracket`, `/lan` | Cut-corner match boxes; crests of the teams that can still come; deadlines where there is no time yet | `drabinka-swiss`, `drabinka-playoffy` |
| Drużyny, team and player | `/teams`, `/teams/<slug>`, `/teams/<slug>/players/<slug>` | Slanted stripes, the crest flies into the header (Herb); line-up, matches, "Styl gry"; the player's panel with the chart | `druzyna`, `gracz` |
| Regulamin | `/rules` | As drawn: contents, numbered rules with links, commentary, questions to the rules | `regulamin` |
| Prywatność | `/privacy` | The live page's text at a reading size | `prywatnosc` |
| Nagrody | `/prizes` (`x-prizes=5`, the default); Wiosenna `&x-pool=2` shows a full invented pool | "Wyścig": a line for each prize with its picture, what it is for, and who is in the running now or who won. The data and the rules: [PRIZES.md](prototypes/navigation/PRIZES.md), "The decision" | `nagrody`, `nagrody-pelna-pula` |


The scroll bar stands only on pages that scroll, thin and in the page's colours (owner, 2026-12-29); no space is reserved for it elsewhere.

**Settled in the rounds of corrections (owner, 2026-12-30):**

- Every match box and the match window have cut corners (top left and bottom right). The window ends above the bottom edge on a computer; on a light theme its face is the tournament's own picture under a thin veil.
- A game's table in the match window shows tower damage instead of GPM.
- Teams stand in alphabetical order. A player's history is the chart ("Wykres").
- A Swiss tournament's bracket page is called "Drabinka".
- Each format has default names for its bracket's sections, and the organizer can change them.
- For the real build: sizes come from CSS, so the first paint is already right after a refresh; the other pages and their pictures load in the background; a team's colour and a small logo are stored at upload.
- An open place in a bracket shows the crests of the teams that can still come. On hover, the matches they come from and go to are outlined, the rest dimmed.
- Where captains set the times, a match has a time only once both teams are known and agreed on it. Until then the bracket and the match window show the organizer's deadline ("do 15 lip"); Terminarz does not list it.
- The match window shows a stand-in's MMR and the replaced player's. "Rezerwowi" shows only for a team with registered substitutes (no local tournament has any).
- "Styl gry" has three columns of heroes (Wybierają, Rywale banują, Sami banują), two to four in each by the window's height.

**The owner's corrections on the real pages (2026-12-29, WP-93).** Where they differ from the list above, these win:

- The match window takes nearly the whole screen. Previous match, round and next match stand in one line at the top, with full team names. Each game shows both teams' side, first pick and bans (a ban says its hero's name on hover), and K/D/A, last hits, hero damage, building damage and net worth. No team records.
- The match window, a team and a player come and go with the "mgła" animation, also from one match or team to the next.
- No coloured bars beside a table that has lines. No +/−; Neustadtl only where it decides a tie.
- On hover, a bracket's or Swiss box shows where its teams come from and where they go, empty boxes and the last round included.
- On a team's page the group has its own line under the tag and the motto.
- Every public page draws the drifting lights of the tournament's two colours. The real frame had lost them; Wiosenna's picture hid it.
- **The tables are "Strefy" (owner, 2026-12-30, version 4 of five; WP-94).** A table is cut into parts named after what waits for their teams ("Ćwierćfinały", "1/8 finału", "Odpadają"), the name over the part; this replaces the line under it. "Grupy" shows the place, logo, name, matches and points. Each group has a tab of its own with the record, games, Neustadtl where it decided, and every result as columns of the same table, split into the same parts; on a phone the results are a table under it. A tournament with one group shows that full table at once.
- **Team logos (WP-94).** All logos of a tournament load in the background after the first page, a loaded one is drawn in the same frame, and a missing file is asked for once in a visit (`src/ui/logo-state.ts`).

**The owner's answers to the critique of the navigation (2026-12-30, WP-95):**

- **Tabela is called Drabinka, with a bracket's icon, wherever it opens a bracket:** a Swiss, a LAN, and any tournament once its playoffs start. That is also when the bracket becomes the page it opens (`tablesDoor`).
- The current place, the tabs' edge and every focus outline use `--site-accent-ink`: the organizer's accent, lightened (darkened on a light theme) until it can be seen.
- A touch screen of any width has the phone's bar, because nothing can be hovered there for its word. Rows of the rail are lower in a short window, so nine places fit.
- The phone's bar names Regulamin, Nagrody and Prywatność. The logo in its sheet is not a link: Start is there once, as a place.
- Search shows the places at once, without the current one; tries again after a failure; offers the closest names for a typo. Its foot opens the list of keys, where the single-character keys can be switched off.
- The sign-in buttons have cut corners, on a phone and on a computer.
- **Left as they are:** the live round's dot has no words, and there is no "skip to the content" link (no keyboard-only visitors expected in the first year).

**Check every page in Firefox as well as in Edge.** The owner uses Firefox. It counts CSS `zoom` twice for a registered `@property` length made of container units, which made the brackets too large there and right in Edge. So `.tb-draw` is not zoomed.

**The owner's answers to the critique of the match window (2026-12-30, WP-96):**

- On a phone a tap on a player's row opens last hits and hero damage; the player's name still leads to their page.
- Before a match the three heroes stand beside the player's name, under "Najczęściej grani"; on a phone, small, under the name.
- Semifinals, quarterfinals and 1/8 finals carry their number ("Zwycięzca półfinału 2", as in the address `semifinal-2`) in the match window. When no team is known on either side, the window is only as high as it needs on a computer.
- A live match shows the game being played too ("Gra 2, trwa"), with who plays; its numbers come when it ends.
- A low window scrolls and keeps the heroes' names. The round stands over the score's centre on a computer.
- A winner's colour that comes from the accent is lifted more toward the text (52% instead of 68%), on every page. A heading colour the organizer chose is used as it is.
- **Left as they are:** the accent on section labels and the picture behind a light window (both are the organizer's choice), bans grey and crossed out (as in Dota), no table markup for screen readers.

**The owner's answers to the critique of the tables, Drużyny, Regulamin and Nagrody (2026-12-30, WP-97).** Where they differ from the lists above, these win:

- **A match nobody came to (a two-way forfeit) gives no points to either team.** The published site still gives one each.
- Neustadtl stands in every row of a group's table, and its word says what it counts. The accent's line stands over every part whose teams go on.
- **A bracket is always a tree on a computer.** One that does not fit scrolls sideways, with the soft edge of the folder tabs where there is more; the Swiss chart does the same once its text would be under 11 px. A phone shows one round at a time, from the one being played now, with a row of names and a swipe; a double bracket starts it with Górna, Dolna and Finał.
- Swiss boxes show the day over the hour where the result will stand. A group nobody has paired yet shows the crests of the teams that can still come (up to six) beside its record; on a phone, a round nobody is known in is one line.
- **Drużyny opens with who plays next, after the tournament with its winner.** A member of a team is led to their next rival, and to their own team when there is none. On a phone the row of stripes starts with "Lista": every team with its whole name.
- A team's page adds its final place to its group once its tournament is over. A line of Mecze opens and closes; "Zobacz mecz" in it leads to the match. A motto may take two lines.
- "Zwycięzca" is one gold mark: over the bracket's final, on Nagrody and on the winner's own page (`src/ui/Winner.tsx`).
- Regulamin: a rule's number copies its link; the browser's search finds text in folded sections; on a phone only the question's field stands over the rules until it is touched.
- Nagrody shows every team still in the running, a name under each picture, and a title.
- Results are written "2:0", records "2–1", days "26 lip". Notes open with a tap as well as under the pointer (`Tips`); a crest's first tap says its name, the second follows it.
- **Left as they are:** the note on the points of teams level in a table, the three heroes of a player, which seeds meet (the organizer decides), a finished Swiss opens its chart.
- **Inne turnieje (owner, 2026-12-30).** The menu in Start's links row shows the tournaments the organizer grouped with this one, in no order of time, and is absent without a group. The grouping is made in the organizer's panel, which has to offer it (WP-18); the prototype lists every tournament.
- **The socials on Start (owner, 2026-12-31).** Plain icons (Discord keeps its button) either in the upper right corner or beside the tournament's title: the organizer chooses in the panel (WP-18). On a phone the first stands in the links row.
- **Dostępność needs its tool (owner, 2026-12-30).** Start's team band and Moja drużyna remind players of their availability, so WP-17 builds the tool (each player marks when they can play, the captain sees the squad together). Without it neither page mentions availability.
- **Only real dates and limits.** The draw has no date in the data, so it is not a stage on Start; the number of places shows only where the organizer set a limit.
- **Check pages at 2560×1440 and 3440×1440 too.** Many visitors have these screens; few have a laptop under 1920 px.

**Approved by the owner on 2026-12-31 (S17): Start and Statystyki's Przegląd.** Picker state: design 10, every variant at its default unless named. The other stats pages, Rankingi and Przygotowanie do meczu were approved in S17b (end of this section).

| Page | Address (`?v=10&t=…&s=…`) | How its rows are shown | Screenshots |
|---|---|---|---|
| Start | `/`, any tournament and moment; `u=player` for a member's part, `x-start-prizes=2` or `3` for one or two prizes | Rows 1 and 3: ten first screens (`x-hero`), the whole logo always uncut. Row 4: signing up is the moment's button, Moja drużyna is in the rail and has a band here. Row 5: the Discord button, Zwiastun, Regulamin, Nagrody and Inne turnieje in one row, the socials as plain icons. Row 6: the moment, the stages, a short table with results, a team, the newest record. Row 8: the sponsor is in the navigation. Pick'em, Fantasy and the cards stand side by side | `start-pdl-s2`, `start-wiosenna`, `start-druzyna`, `start-nagrody`, `start-telefon` |
| Statystyki, Przegląd | `/stats`, any tournament and moment | "Scena": seven topics on the left with their best number, the chosen one on an open stage with its own picture; the list moves on by itself. Under it "Od ostatniej rundy" (or "zeszłego tygodnia"), the visitor's own numbers and the radar to Przygotowanie do meczu. On a phone the topics stand one under another | `statystyki-pdl-s2`, `statystyki-letnia`, `statystyki-wiosenna` |

- **The organizer chooses for Start** (WP-18): the first screen's style, the glow under the logo (off by default), the place of the socials, the sponsor (mark, name, address) and the tournaments in Inne turnieje.
- **With one or two prizes Nagrody has no page of its own:** they are a band on Start, and neither the links row, the phone's bar nor the site map offers `/prizes`; the address leads to Start. From three prizes on, the page stays as approved.
- **A member sees their five on Start** as whole heroes on one line, each player's most played, the best player in the middle. Heroes are never cut by a rectangle.
- **The radar never names a match.** Its words speak of the tool, which is open for every pair of teams. Its three heroes are the next opponent's most played (for a visitor without a team, those of the season's next match). Only a player's link opens on their own pair.
- **Zaawansowane is gone** from Statystyki, for good.
- **Letnia uses the font of both PDL seasons, Oxanium** (its own heading font no longer exists). The importer writes it (`scripts/import/legacy-letnia.ts`); a database imported earlier shows it after its next import.

**Approved by the owner on 2026-12-31 (S17b): the pages of Statystyki, Rankingi and Przygotowanie do meczu.** Picker state: design 10, every variant at its default (version 2 of each page, "Mgła" for the heroes' entrance, version 3 "Pasy" of Przygotowanie). Addresses under `/prototype/navigation`, `t=pdl-s2` and `t=wiosenna`, any moment. Screenshots `statystyki-*` and `przygotowanie-*`. How each is put together: the prototype's `_shared/README.md`.

| Page | Address | How it is shown |
|---|---|---|
| Rankingi | `/stats/rankings` | "Scena": the best three as whole heroes, the rest as a list |
| Liderzy | `/stats/leaders` | "Podium" |
| Drużyna tygodnia (kolejki) | `/stats/team-of-the-week` | "Pasy": five slanted stripes by position; the hero of the open one moves by itself |
| Osiągnięcia | `/stats/achievements` | "Gablota" with the portraits scattered and drifting |
| Rekordy | `/stats/records` | "Galeria" |
| Kronika rekordów | `/stats/chronicle` | "Schody": every holder on a step alike: value, face, name; all categories visible |
| Historie | `/stats/stories` | "Scena", with previous and next |
| Laboratorium | `/stats/lab` | "Mapa": named axes with units, grid, medians, r, the values at the cursor, zoom by dragging; also as a table |
| Dossier gracza | `/stats/dossier` | "Plakat"; the selector is a band of team stripes, the open one holds its five with their positions |
| Giełda graczy | `/stats/stocks` | "Notowania" with a moving ticker |
| Lista tierów | `/stats/tiers` | "Półki", with everything the live page does: heroes and players, positions, an own list by dragging, start again, download as a picture |
| Bliźniacy | `/stats/twins` | "Lustro", the same selector |
| Ranking Elo | `/stats/elo` | "Linie": by days of games, a long season by its rounds or weeks; every line reaches today, equal ratings run side by side, a dotted pointer leads to the crest |
| Odciski drużyn | `/stats/fingerprints` | "Koło", the band of team stripes |
| Kolekcja bohaterów | `/stats/collection` | "Album", the band of team stripes |
| Bohaterowie | `/stats/heroes` | "Ściana" |
| Pokój draftu | `/stats/draft` | "Kroki" |
| Meta tygodnia | `/stats/meta` | "Scena" |
| Duety i kontry (was Konstelacja) | `/stats/matchups` | "Towarzystwo": a hero, their best company and hardest rivals |
| Przygotowanie do meczu | `/prep`; `u=captain` for a captain's own match | "Pasy": a page of its own over the whole window. Steps Gracze, Ich drafty, Plan, Draft, Ściąga with "Dalej" always in one place; the draft's strip stays at the bottom. Every function of the live tool. A phone has a shorter page: rivals, their drafts, the sheet |

- **Przygotowanie do meczu is not in the navigation and has no tabs of Statystyki.** Its ways in: Przegląd's radar, a match, my team, Terminarz, the search.
- **Wyścig is out.**
- **Przegląd's small Elo chart is built like Ranking Elo** (owner, 2026-12-31): by days of games, a long season by its rounds or weeks, every line up to today, equal ratings side by side. The prototype's Przegląd still draws the old one; here this line wins.
- **Zagraj is not approved.** The quick games (three live ones and ten new) get their own step (S17c); the prototype's are the starting point. Until then the three live games stay as they are.
- **A whole hero never stands behind a rectangle, comes out of the mist and then moves** without a blink, a shadow of its own or a visible change from picture to film.

**Where every place stands (2027-01-01).** Real: Start, Statystyki with Rankingi, Przygotowanie do meczu, Terminarz and the match window, Tabela and Drabinka, Drużyny with the team and the player, Regulamin, Nagrody, Prywatność, the frame with the search and the phone's navigation. Drawn in the prototype but not approved: Pick'em (WP-87), Fantasy (WP-88), Moja drużyna (WP-17), the caster corner, the account, sign-in and notifications (WP-38), the quick games (S17c). Not designed for the new look: the team's sign-up form (WP-44), the organizer's panel (WP-41 and WP-42 to WP-46). The card game moves as it is (WP-40).
