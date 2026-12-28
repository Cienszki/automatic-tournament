# What every page does today, and what the prototype has of it

Written on 2026-12-21 (S12p, after Round 7). The owner asked for it because the prototype seemed to rebuild each page from scratch and to lose what the live site does. Six explorer agents read the live code and the prototype, and Opus checked the disputed points against production (`origin/feature/multi-tournament-platform`). **Use this file as the checklist for every package that builds a real page:** each row is either built, or marked "drop" by the owner in the last column. It is not decided by a package on its own.

**How to read it**
- **Live** means what production shows. The legacy home page (`src/components/tournament/FullScreenHomePage.tsx` and its sections) is what visitors use. Where the overhaul's newer pages (`src/app/[tournamentSlug]/schedule`, `/teams`, `src/features/*`) differ, the row says so.
- **Prototype** is `/prototype/navigation` v10 as of Round 7:
  - **Yes** means it is there.
  - **Part** means some of it is there.
  - **No** means it is missing.
  - **New** means only the prototype has it.
  - **Dropped** means the owner decided to drop it (with where).
- Code references are short: `TeamsSection:569` means `src/components/teams-section/TeamsSection.tsx` line 569. The full reports with every line are in the session transcript; the files named per page are where to look.
- **Owner** is empty on purpose. The owner decides each page's rows when that page is built for real (2026-12-21), except for the decisions below.

## Owner's decisions (2026-12-21)

- **Pick'em and the Fantasy game are remade from scratch:** the whole systems (rules, data, saving, admin, pages), not only their pages. The Pick'em and Fantasy rows below describe what exists today and are not a checklist. **Fantasy points for players stay** as they are (shown on team and player pages and in Rankingi).
- **Start teases every page in the navigation.** Each place the rail offers has something on Start that makes a visitor want to click it, so people reach pages out of curiosity, not only when they come looking for something. Worked out in detail when Start is built.
- **Terminarz, the match window, Drużyny, Tabela, Regulamin, Nagrody, Prywatność (2026-12-28, S14):** the owner took the session's suggestions "for now" and judges the rest by eye on the prototype. An empty cell on these pages means keep.
- Every other page: its rows are decided when that page is built.

Three things the brief assumed turned out wrong:
- The live Start has no countdown, live banner, sponsors row or previous-editions menu. The prototype added those.
- The live Pick'em has no leaderboard.
- The live Fantasy page only displays a lineup and has no way to pick one.

## Two answers first

**Is everything loaded once, so a page change only shows a different screen?** Yes. The prototype's server page reads the tournament once and hands it all to the browser. Every move after that is made from memory (`src/app/prototype/navigation/[[...path]]/page.tsx`, first comment). Three things still load on first use:

| What | Why it loads on first use |
|---|---|
| Each Statystyki page's code (`StatsScreens.tsx:23-24`) | Its code is a separate download. |
| The card game's code (`CardScreens.tsx:131`) | Its code is a separate download. |
| The cards themselves | Built from every game of the season the first time Gra karciana opens (`cardsOf`, `CardScreens.tsx:26`). The landing then draws a wall of about 60 detailed cards at once. |

That is why Gra karciana opens more slowly than the other pages. In dev mode (the command you run), each page's code is also compiled on its first visit, and the card code is the largest. I have not measured how much each cause adds. The fix for the real build is to build the cards and fetch the card code while the visitor reads the first page, and to draw a lighter wall.

**Are the pages being built from scratch?** Mostly, yes.

| Built from scratch | Reused from the live code |
|---|---|
| Terminarz, the match sheet, Tabela, brackets, Drużyny, Moja drużyna, account, Pick'em, Fantasy, Przygotowanie, Rankingi, the caster corner, Start's blocks, the frame | the 20 Statystyki pages (through their catalogue), the card faces and the card match engine, the hero video, the rules text renderer and the privacy page |

The cause is a rule in the prototype's README (`_shared/README.md`, "Gotchas"): the live components read Firestore directly, so the prototype, which runs on a made-up season, may not import them. Each page was redrawn on fake data, and each round fixed only what was noticed.

The risk is real if the real pages are built by porting the prototype's screens. They must not be. The real-page packages (WP-09b, WP-09c, WP-10, rewritten in S12d) build on server data with the parity method: the old page's behaviour is ported and compared. The prototype then supplies only the navigation and the look. This file adds the list of behaviours that must come across.

## Start and the frame around every page

Live: `FullScreenHomePage.tsx`, `layout/TournamentNavbar.tsx`, `HomeNavigationContext.tsx`, `useSnapScroll.ts`, `features/tournaments/components/*`, `layout/Footer.tsx`, `notify/NotificationBell.tsx`, `auth/NavLogin.tsx`, `card-lab/PackFinder.tsx`, `rules/RulesAssistant.tsx`, `(legacy)/{rules,prizes,privacy}`. Prototype: `_designs/v9-klasyka/{Start,Frame,Header,Phone,Stage,Search}.tsx`, `v10-klasyka-z-boku/rail.tsx`, `_shared/screens/TextScreens.tsx`.

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| 1 | Hero in the organizer's layout: video, three images, or logo with promo; phone video, CRT effect, poster fallback | `FullScreenHomePage:752-968` | Yes (reuses `HeroVideo`) | |
| 2 | Loading cover until the hero videos show a frame (first page of a visit, at most 1.2 s) | `HeroGate.tsx` | Dropped ("no loading screens", CLASSIC) | |
| 3 | Title and description | `:610-628` | Yes | |
| 4 | "Zapisz drużynę" for visitors, "Moja drużyna" for captains and casters | `:638-664` | Part (register is the moment's button; Moja drużyna is in the rail) | |
| 5 | Discord and trailer buttons; Discord, Twitch, YouTube, Instagram and TikTok icons; Regulamin link | `:666-742` | Yes | |
| 6 | Countdown, live score, champion, the stage of the tournament, latest results and records | none | New | |
| 7 | Previous editions; an old edition's address forwards to the newest (`?noredirect=1` stays) | forwarding only, `TournamentRedirect` | New menu; forwarding not checked | |
| 8 | Sponsor slot in the navbar on every page, cycling slides (interval, fade, link, width) | `TournamentNavbar:41-130` | Part (a still row at the end of Start only) | |
| 9 | Navbar entries: Tabela (Grupy, Dywizje), Playoffs, Terminarz, Drużyny, Statystyki, **Pick'em**, Gra karciana, **Nagrody**, Admin | `TournamentNavbar:307-806` | Part (Pick'em and Fantasy hidden under Statystyki › Zagraj; Nagrody only on Start; Admin in the account menu) | |
| 10 | Grupy has a drop-down with every group | `:480-521` | Part (folder tabs on the page) | |
| 11 | Navbar styled by the organizer (colour, opacity, blur, font) | `:207-269` | No | |
| 12 | Two logos: organizer's leads to the platform's landing page, tournament's leads to Start | `NavbarLogos.tsx` | Part (no link to the landing page) | |
| 13 | Sign-in with Discord and Google; Discord hidden when the organizer turns it off | `NavLogin.tsx` | Part (faked; no Discord switch) | |
| 14 | Bell: unread count (9+), checks every 90 s while the tab is visible, opening marks all read | `NotificationBell:80-154` | Part (dot and list from fixtures) | |
| 15 | Bell: mute one kind with "Cofnij", Discord DM per kind, "send a test", "Discord blocks DMs" warning | `NotificationBell:131-260` | Part (three local switches) | |
| 16 | A new notification refreshes the card game's duels (`inbox:new`) | `NotificationBell:92` | No | |
| 17 | Avatar menu: Konto, Wyloguj, Steam, Prywatność, Admin, Caster | `Footer:131-150` | Yes | |
| 18 | Toasts after actions, site-wide | `app/layout.tsx:90` | No | |
| 19 | Card pack finder: a pack peeks in from the edge now and then for signed-in visitors; a click claims it | `PackFinder.tsx`, on every page | No | |
| 20 | Old addresses `?view=…&group=…&team=…&sv=…` open that section and state | `FullScreenHomePage:348-368` | No (new real addresses; old links need forwarding) | |
| 21 | Snap scrolling between sections, dot navigation on the right | `useSnapScroll`, `:139-208` | Dropped (rail and pages, CLASSIC) | |
| 22 | Phone: hamburger menu, sticky header with the bell | `TournamentNavbar:277-428` | Dropped (bottom tab bar, CLASSIC "Phone") | |
| 23 | Footer with social icons and sign-in | `Footer.tsx` | Dropped (CLASSIC round 2) | |
| 24 | Keys 1 to n, `/`, Ctrl+K search, ←/→, Esc; site-wide search of players, teams and matches | none | New | |
| **Regulamin** | | | | |
| 25 | Contents list, active section lit, numbered rules with links | `rules/page.tsx:41,175-234` | Yes | |
| 26 | Sections fold and unfold; organizer's commentary under a rule, shown on demand | `:34,304,368,417` | Part (all open, commentary always shown) | |
| 27 | **Ask the rules (AI, Gemini):** signed-in only, daily limit with "Pozostało pytań dziś", conversation history, cited rules jump and light up, "not covered" warning, disclaimer | `RulesAssistant.tsx` | Part (canned keyword match, no AI, limit or history) | |
| **Nagrody, Prywatność** | | | | |
| 28 | Prizes by category with gold, silver, bronze and special tiers; hidden prizes left out | `prizes/page.tsx:15-30,190-230` | Part (plain list; the organizer's prize graphic is supported) | |
| 29 | Privacy page | `privacy/page.tsx` | Yes (the live page itself) | |

## Terminarz and the match window

Live: `src/components/schedule/{ScheduleSection,schedule-model}.ts(x)` (production's home page), `src/components/divisions/MatchDetailModal.tsx` (match window). The overhaul's newer `/schedule` (`src/features/schedule`) and the old `ChronologicalCarousel` put five matches in a column instead. Prototype: `_designs/v9-klasyka/{SchedulePoster,ScheduleCalendar,MatchSheet}.tsx`, `_shared/screens/MatchScreen.tsx`, `_shared/season/units.ts`. `_shared/screens/ScheduleScreen.tsx` is an earlier port of the live section that v10 no longer shows. It still holds rows 9 to 11 and 20 to 21.

**Wiosenna (MMR-limited) is the owner's complaint, and it was a wrong brief.** Production's Start page has:
- a strip of every match day across the top, grouped under month names ("czerwiec 2026", "lipiec 2026");
- each day with its weekday letter, a progress bar, a red dot when live, and "dziś";
- three to five day columns side by side below, the visible days lit in the strip as a range (`ScheduleSection:108-160,271-289,343,375`).

Round 7's brief asked for "columns of five matches", taken from the other component, so WP-82 built that. To fix: day columns again, several at once, with the month-grouped strip.

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| 1 | MMR-limited: one column per match day (weekday, date, "x/y rozegrane"), as many side by side as fit, up to 5, arrows | `schedule-model:136`, `ScheduleSection:271-289,343,375` | **No** (5-match columns) | keep the day columns; drop the "x/y rozegrane" text. Not tabs grouped by month: see `NAVIGATION.md` 9 (2026-12-28) |
| 2 | Day strip grouped by month, progress per day, live dot, "dziś", tooltip "x / y meczów rozegranych", visible range lit | `ScheduleSection:108-160` | **Part** (tabs with progress; no month groups, no "dziś") | keep the use (what is when, live, today); no month groups (2026-12-28) |
| 3 | Opens on the next match day | `schedule-model:152` | Yes | |
| 4 | Row: time, crests, names, stage tag ("Grupa A", "Playoffs · U2A") | `ScheduleSection:201-267` | Yes | |
| 5 | Live row: "Na żywo", pulsing bar, score | `:226` | Yes (plus game number, stream button, live panel) | |
| 6 | A row within 24 hours is highlighted | `:210,218` | No | drop |
| 7 | **Casters of a match** with a microphone icon in the row | `:217,245` | No (only a caster's own "Castuj") | |
| 8 | **"Zmiana terminu"** badge while a new time is proposed | `:211,248` | No | |
| 9 | Undated match: "TBD" and "do dd.mm" (the deadline) | `:233-237` | Part (no deadline) | |
| 10 | Tags: tiebreak, showmatch, rematch, "Powtórzony" (dimmed), walkover, Bo | `:214-222,247` | Part (no showmatch, no replayed) | |
| 11 | Winner lit in the accent, loser dimmed | `:186-196` | Yes | |
| 12 | Line under the title: live matches, else "Następny mecz" with day, time and "za 2 dni" | `:57-100` | No in v10 (exists in the unused `ScheduleScreen`) | drop |
| 13 | **"Twój następny mecz"** for a captain's own team, also undated | `schedule-model:252`, `:62,86` | No in v10 | |
| 14 | "Przygotuj draft ›" on the next match | `:95` | Part (match sheet only) | drop in the list; keep in the match window |
| 15 | Arrows name the neighbouring step | `:164-175` | Yes | |
| 16 | Empty: "Terminarz pojawi się po zaplanowaniu meczów." | `:427` | Yes, better (season calendar before the draw) | |
| 17 | League: matchdays by "Runda N", playoffs by round | `schedule-model:101-113` | Yes | |
| 18 | League: **all divisions side by side** in tier order, tier colours, empty divisions shown | `schedule-model:165-172` | Part in v10 (one list with a small division tag) | |
| 19 | Swiss: rounds, future ones "Pary jeszcze nieznane", bye line "Wolny los" | `schedule-model:115-134`, `:400-421` | Yes | |
| 20 | Swiss: each team's record before the round ("2–1") beside its name | `schedule-model:215-236` | No in v10 | |
| 21 | LAN as one step | `schedule-model:132` | Yes | |
| 22 | Every step has a shareable address | none | New | |
| **Match window** | | | | |
| 23 | "Na żywo" or "Ukończony" pill, winner's trophy | `MatchDetailModal:311-320` | Yes | |
| 24 | **Upcoming date as "Dodaj do kalendarza Google"** | `:321-352` | No (a countdown instead) | |
| 25 | **Casters with avatar and their stream link**, co-casters | `:356-380` | No (only the tournament's Twitch) | |
| 26 | Crests, names, score, Bo | `:383-446` | Yes (plus team links, records) | |
| 27 | **Draft penalties** ("Kary draftu") | `:452-459` | No | |
| 28 | Per game: number, length, walkover, winner, **OpenDota link**; per player nickname, **MMR**, hero, K/D/A, GPM/XPM, stand-in "za X" | `:462-636` | Part (adds bans, net worth, MVP; no OpenDota link, no MMR) | |
| 29 | "Zastępstwa": who stood in for whom, whole series or per game | `:645-689` | Part (one line, no per-game scope) | |
| 30 | Upcoming or live: both line-ups with roles, MMR, stand-in arrows | `:693-716` | Part (no stand-in arrows, substitutes hidden) | |
| 31 | Prev/next match, own address, drag-to-close on a phone, head-to-head, live game panel | none | New | |

Proposing, accepting and withdrawing a match time is not on Terminarz in either version. It is in Moja drużyna.

## Tabela, groups, brackets, Swiss and LAN

Live: `FullScreenHomePage` groups and playoffs sections, `pdl/DivisionTable`, `divisions/{InlineDivisionView,DivisionStandingsTable,FixtureCrossbox}`, `playoffs/{MirroredPlayoffBracket,BracketMatchCard,SeasonPointsTable}`, `format-preview/{LanQualifierSection,FormatViews,FormatFlow,FinalTable,LanBracket}`. Prototype: `_shared/screens/{TablesScreens,BracketScreens,SwissChart}.tsx`, `_shared/pieces/GroupTable.tsx`. It reuses the Swiss and LAN rules (`format-preview/model`); the rest is new.

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| 1 | Section named by format: Tabela, Grupy, Dywizje; Playoffs beside it, open by default once playoffs show | `FullScreenHomePage:287,300,589,1031` | Yes (folder tabs; opens on the playoffs once they start, checked 2026-12-28) | |
| 2 | Before the start: "Tabele pojawią się…" | `:591,1065` | Yes, better (format preview, places taken, empty tables) | |
| 3 | Overview: every group's table in its colour with its medal; a click opens the group | `DivisionTable:25-162` | Yes | |
| 4 | **Tie-break score on hover (Neustadtl; Buchholz for Swiss)** | `DivisionTable:140`, `DivisionStandingsTable:263-271` | **No** | |
| 5 | Columns: place, crest, name, M, W/D/L, Pkt | `DivisionStandingsTable:216-222` | Yes (adds game difference, games W–L) | |
| 6 | **Form: the last 10 results** beside each team | `DivisionStandingsTable:74-100,313` | **No** | drop |
| 7 | **Organizer's qualification marks**: top N or bottom N, in their own colour | `DivisionStandingsTable:51-71` | Part (a "dalej/spada" line drawn from the organizer's counts, checked 2026-12-28; the mark's colour is lost and several marks at one end become one line) | |
| 8 | BYE row in Swiss, greyed | `:255` | No (the prototype's tables list real teams only, checked 2026-12-28) | drop |
| 9 | Row leads to the team | `:162,253` | Yes (own team marked) | |
| 10 | Group page: medal, name, matchday text, "Wszystkie grupy" | `InlineDivisionView:45-244` | Part (no matchday text; tabs instead of the back link) | |
| 11 | Crossbox of who played whom, hover lights row and column, date of upcoming, click opens the match | `FixtureCrossbox:57-239` | Yes | |
| 12 | Bracket fits the screen; live card pulses; date or score; winner lit | `MirroredPlayoffBracket:88-130`, `BracketMatchCard:50-150` | Yes | |
| 13 | Mirrored double bracket, codes "UB R1", "U2A Winner" | `MirroredPlayoffBracket:132-216` | Dropped (plain names, no codes; CLASSIC Round 7) | drop |
| 14 | Bye in a bracket drawn as an empty dashed card | `:190` | Part (hidden) | |
| 15 | Times a captain set are merged into the bracket | `:38-55` | Yes (a match has one time everywhere, so there is nothing to merge, checked 2026-12-28) | |
| 16 | **League season points table: ranking, top 4 marked as going to playoffs** | `SeasonPointsTable:19-135` | **No** | later |
| 17 | LAN qualifier views Swiss, Tabela, LAN | `FormatViews:21-133` | Yes | |
| 18 | Swiss chart: matches by record; hovering a match draws where its teams came from and go | `FormatFlow:220-540` | Part (fits the screen; no hover lines) | |
| 19 | Final table: places, LAN badge, record, two columns above 14 teams | `FinalTable:15-67` | Yes (adds stage tables) | |
| 20 | Refreshes every 60 s and on returning to the tab | `LanQualifierSection:24-47` | Not applicable (fake season); needed in the real build | keep for the real build; nothing to design |
| 21 | Hovering a team lights its path through the bracket | none | New | |

## Drużyny, a team and a player

Live: `src/components/teams-section/{TeamsSection,data,fit}.ts(x)` (production's home page). The overhaul's newer `/teams` is a plain card grid (`src/features/teams`). Prototype: `_designs/v9-klasyka/{Teams,TeamStripes}.tsx`, `_shared/pieces/team.tsx`. It reuses only the logo colour and hero names.

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| 1 | Crest wall in registration order, chosen team lit, colour from its logo | `TeamsSection:144-186,655` | Yes (and "Pasy") | |
| 2 | Banner: crest, name, tag, division, status (pending, verified, rejected, **eliminated, warning, banned**), motto | `:34-41,257-262` | Part (statuses only before the draw, three of them) | |
| 3 | Numbers: series, games, win %, fantasy points, total MMR, **each with an explaining tooltip** | `:229-237` | Part (no tooltips) | |
| 4 | Form bars | `:268-274` | Yes | |
| 5 | Captain's Discord with a copy button | `:76-87,275-280` | Yes | |
| 6 | **Next match panel**: opponent (a click switches to that team), date, Bo, "Szczegóły meczu" | `:285-301` | Part (a row in the list; the opponent leads to the match) | |
| 7 | **Last series** with a click to the opponent | `:302-315` | Part (a row in the list) | drop |
| 8 | Line-up in role order, role icon with tooltip, avatar, MMR, best player ringed, fantasy score, two main heroes, coach | `:325-376` | Yes (no role tooltip) | |
| 9 | Matches as games: **kills, length**, win bar; paged to fit; a click on the opponent's crest goes to that team | `:380-435` | Part (series with score and date; no kills, length, paging, opponent jump) | |
| 10 | Style: game length, kills, Radiant %, Dire %, with tooltips | `:498-503` | Part (no tooltips) | |
| 11 | Hero strips: most picked, banned against them, banned by them | `:519-521` | Yes | |
| 12 | Before the season: favourite pub heroes per player | `:471-496` | Yes | |
| 13 | Player: avatar, role, MMR, Steam, Dotabuff, OpenDota | `:543-568` | Part (links only from a 17-digit Steam id; live also uses the profile link and OpenDota id) | |
| 14 | **Player's smurf accounts** (up to 3, each with links) | `:569-578` | **No** | |
| 15 | Player: games, win %, K/D/A, points, hero strips (season, pubs 6 months, pubs overall), game history | `:579-623` | Yes (not paged) | |
| 16 | Esc closes the player | `:658-664` | Yes (Escape goes up to the team, checked 2026-12-28) | |
| 17 | `?team=` address | `FullScreenHomePage:348-352` | Yes (`/teams/<team>`, and a player address, new) | |
| 18 | Animation between teams | `:240-250` | Yes (five versions; owner likes "Herb") | |
| 19 | Empty: "Brak zarejestrowanych drużyn. Bądź pierwszy!" | `:666-672` | Yes, better (places taken, countdown, register) | |
| 20 | ←/→ next team, swipe on a phone, prev/next player | only Esc | New | |

## Moja drużyna and the account

Live: `src/components/team/{MyTeamView,TeamDesk,MatchPanel,SquadView,Availability}.tsx`, `pdl/my-team/{PDLStandinRequest,PDLCoachSection}.tsx`, `account/{AccountPage,CasterDesk}.tsx`, `notify/NotificationBell.tsx`, `(legacy)/{register,newcaptain}`. Letnia (legacy) has its own `components/app/my-team/*`. Today only the captain sees the team: it is loaded by `captainId` (`MyTeamView:445`). Prototype: `_designs/v9-klasyka/MyTeam.tsx`, `_shared/screens/{AccountScreens,RegisterForm}.tsx`. It reuses nothing, and everything runs on fixtures. CLASSIC calls it "a proposal; the owner judges it". **None of the missing rows was dropped by a decision.**

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| 1 | Tabs Mecze, Skład, Dostępność | `TeamDesk:36-40` | Part (one desk page) | |
| 2 | Match list: upcoming then played, opponent, time or "Termin do ustalenia", score, Bo, playoff code | `TeamDesk:144-215`, `MatchPanel:47-51` | Part (next match plus results) | |
| 3 | Pulsing dot on a match that needs an answer | `TeamDesk:155-160` | Part (a task list instead) | |
| 4 | Opponent link, "Przygotuj draft", "Szczegóły meczu" | `MatchPanel:78-79` | Yes | |
| **Match time** | | | | |
| 5 | **Propose a date and time**, within the reschedule rules, rules shown, error when broken | `MatchPanel:152-231`, `lib/reschedule-rules.ts` | **No** | |
| 6 | **Accept or reject the rival's proposal**; withdraw your own; see approved or rejected | `:181-209` | Part (one "Potwierdź termin" button) | |
| **Lobby** | | | | |
| 7 | Lobby name and password; the bot opens it N minutes before | `MatchPanel:291-301` | Part (fake data; copy buttons new) | |
| 8 | "Invite didn't arrive?" steps for an English or Polish Dota client, remembered | `:238-323` | No | |
| 9 | In the lobby: `!r` to ready, "tell the admin" | `:325-332` | No | |
| 10 | Without the bot: which captain creates game 1 and game 2 | `:335-338` | No | |
| 11 | Pick priority (coin, loser) and lateness walkover rules | `:346-367` | No | |
| 12 | Lateness penalty banner; admin's draft penalties with a to-do | `:91-105,283-289` | No | |
| **Stand-ins and coach** | | | | |
| 13 | **Ask for a stand-in**: replaced player, games, nick, Steam, MMR, smurfs; edit, cancel, appeal | `PDLStandinRequest:606-713`, `MyTeamView:1169-1195` | **No** | |
| 14 | **Approve or reject the opponent's stand-in** with a reason; history; to-do | `MatchPanel:127-135`, `MyTeamView:321-336` | **No** | |
| 15 | Coach per match (league) with a 24 h lock and reminder, or for the team (others) | `MatchPanel:111-117`, `SquadView:333-340` | No | |
| **Squad** | | | | |
| 16 | **Edit the roster**: nick, role, Steam, refresh from Steam; add with Steam check; remove or restore | `SquadView:230-640` | **No** (read-only) | |
| 17 | Transfer window open or closed, transfers used of the limit, duplicate-role and 5-player checks | `SquadView:190-226` | No | |
| 18 | MMR-limited: MMR cap check, MMR screenshot, smurfs dialog | `SquadView:332-341,480-626` | No | |
| 19 | **Team name, tag, logo upload**, captain's Discord | `SquadView:~700-725` | No | |
| 20 | Confirm dialog on save, "Cofnij zmiany" | `:356-378` | No | |
| 21 | Role icons and total MMR; confirming the squad during sign-ups | none | New | |
| **Availability** | | | | |
| 22 | **Scrim windows**: add day, from, to, BO1/BO2, note; a week calendar of every team's windows, overlaps of 1 h or more lit; a click copies that captain's Discord | `Availability:97-225` | **No** | |
| 23 | Each player's "when I can play" grid | none | New | |
| **Status and extras** | | | | |
| 24 | Team status banner (pending, rejected, eliminated, warning, banned), updated live | `TeamDesk:41-47`, `MyTeamView:646-658` | No | |
| 25 | Division, place, transfer-window notice | `MyTeamView:1684-1714` | Part (place) | |
| 26 | Captain's to-do strip | `TeamDesk:119-135` | Yes (different tasks) | |
| 27 | Letnia: own team's stats, player analytics, match history | `MyTeamView:1577-1594` | No | |
| 28 | "Zarejestruj drużynę" when you have none and sign-ups are open | `:1613-1617` | Yes | |
| **Account** | | | | |
| 29 | Avatar from Google, Discord, Steam or a link; rename (32 characters) | `AccountPage:145-196` | No | |
| 30 | Link and unlink Discord, Steam, Google | `:199-210` | Part (shown only) | |
| 31 | Admin and caster doors; "Zgłoś się na castera" with pending or declined | `:211-228` | Yes | |
| 32 | Caster desk when you have no team; sign out | `:229-248` | Yes | |
| **Registration and captain change** | | | | |
| 33 | Form: name (3-20), tag, Discord, motto, **logo (5 MB)**, 5 players with Steam, unique roles, rules box, checks | `register/page.tsx:20-60` | Part (no logo, Discord or checks) | |
| 34 | Window states: not open yet, closed, **full**, deadline | `:508-525` | Part (countdown, closed) | |
| 35 | MMR-limited: MMR, screenshot, cap; smurfs; Swiss seeding by MMR | `:384,929-1056` | Part (MMR and cap) | |
| 36 | Redeem a captain-change code (`/newcaptain`) | `newcaptain/page.tsx:41-60` | No (planned as the hand-over of the captain's role) | |

## Pick'em, Fantasy, Przygotowanie, Rankingi, the caster corner

Pick'em and the Fantasy game are remade from scratch (owner's decisions above); their rows are a record of today, not a checklist.

Live: `(legacy)/{pickem,fantasy,caster}`, `components/draft-prep/*`, `tournament/RankingsView.tsx`, `caster-corner/*` (version 1), `account/CasterDesk.tsx`. Prototype: `_shared/screens/{GameScreens,PrepScreen,StatsScreens,OtherScreens}.tsx`, `_shared/season/games.ts`. All of these are re-implemented.

**Why you found no Pick'em or Fantasy.** On the live site Pick'em is a navbar button wherever it is on. In the prototype both sit inside Statystyki › "Zagraj" (`model.ts:105-113`).
- Pick'em is on only for wiosenna and pdl.
- Fantasy is on only with `?on=fantasy`.
- Without the flag, both addresses show "not found".

To fix: their own rail word when switched on, as the live navbar does. Live Fantasy has no link at all today (SCREENS.md §5 decided it becomes visible when switched on).

| # | Functionality | Live | Prototype | Owner |
|---|---|---|---|---|
| **Pick'em** | | | | |
| 1 | Guest: sign-in card | `pickem/page.tsx:479-517` | Yes | |
| 2 | Baskets by final place, points per basket; bracket size minus byes | `:53-163` | Yes (no bye setting) | |
| 3 | Drag teams into baskets, "n / limit", reset, send only when full | `:332-638` | Yes (also click and keyboard) | |
| 4 | Deadline; saving blocked after it | `:165-175,346-355` | Yes | |
| 5 | Saved on the server and loaded back | `:251-260,372-390` | No (browser only, prototype) | |
| 6 | **Asks for a Discord nickname before saving** | `:419-432,567-573` | No | |
| 7 | **Organizer's instructions** under the baskets | `:545,623-633` | No | |
| 8 | "Pick'em later" for league and Swiss | `:519-543` | Part (plays for any bracket) | |
| 9 | Leaderboard, hits, possible points | none | New | |
| **Fantasy** | | | | |
| 10 | Budget bar, "n / 5", lineup by role, round lock, sign-in card | `fantasy/page.tsx:147-256` | Yes | |
| 11 | Picking players and saving (the API exists, the page has no picker) | `api/fantasy/save-lineup` | New (picker, budget check) | |
| 12 | Leaderboard (live: placeholder text; the API exists) | `:260-273` | New | |
| 13 | Points calculator (`FantasyScoreCalculator`, not linked anywhere) | orphaned | No | |
| **Przygotowanie do meczu** | | | | |
| 14 | Five steps: Składy, Rywale, Plan banów, Symulacja, Ściąga | `P2Briefing.tsx:30` | **No** (one briefing page) | |
| 15 | Choose us and them; open from a match | `ui.tsx:158-188`, `open.ts:21` | Yes | |
| 16 | Line-ups with stand-ins, change a player per slot | `state.tsx:73-215` | Part (read-only lanes) | |
| 17 | Rivals' hero pools by period and source, order prediction | `RivalPlayers` | Part (top 3 heroes per lane) | |
| 18 | **Counter bans and a ban plan; draft simulator; cheat sheet copied for Discord** | `P2Briefing`, `workbench.tsx`, `sheet.tsx` | **No** | |
| 19 | Players' public ranked history; choices remembered; "Jak korzystać" | `state.tsx:40-70`, `guide.tsx` | No | |
| 20 | Win chance | `ui.tsx:612` | Yes (plus head-to-head) | |
| **Rankingi** | | | | |
| 21 | Teams and five roles, average score | `RankingsView:311-318` | Yes | |
| 22 | Hover detail of an entry; drag to scroll | `:83,299-302` | No (rows link to the team or player, new) | |
| **Kącik castera (version 1)** | | | | |
| 23 | Casters only, others "Zgłoś się"; sign-in gate | `CasterCorner:15-63` | Yes | |
| 24 | Match switcher Castujesz, Nadchodzące, Rozegrane, with search; `?match=`; opens on your next | `ui.tsx:118-142`, `data.tsx` | Part (no Rozegrane, no search) | |
| 25 | Series header: crests, form, chance, Bo, stake, stage | `V1Board:117-135` | Part (no form, no stake) | |
| 26 | Lineup by position with chosen stat fields, signature heroes, stand-ins | `V1Board:23-62` | Part | |
| 27 | **Choose up to 4 number fields and a topic strip (remembered)** | `V1Board:64-85` | No | |
| 28 | **Notes per player and a "say" line; pinned and used topics; a player's dossier** | `V1Board`, `data.tsx:155-158` | No (generated talking points) | |
| 29 | Ranked history of players outside the tournament | `data.tsx:~125-135` | No | |
| 30 | Claim a match, co-cast, give it up, lead caster; edit the stream link | `CasterDesk.tsx:1-101` | Yes | |

## Statystyki and Gra karciana

- **Statystyki:** the 20 pages and Zaawansowane are the live code, loaded through the live catalogue (`StatsScreens.tsx:8,23-24`). The overview (`StatsHub.tsx`) and Rankingi are new. Przygotowanie sits in the hub on both.
- **Gra karciana, live:** landing with sign-in, Album, packs and opening them, deck builder, the Outposts game, duels by link (`/cards/duel/<id>`), and the pack finder on every page (about 4,300 lines in `components/card-lab`).
- **Gra karciana, prototype:** a guest landing, a lobby with an automatic deck, a made-up ranking and duels, a difficulty choice, and the live match engine against the computer. **No Album, packs, deck builder, collection, Outposts or duel links.** The real card game is its own package (WP-40).

## The pattern

- **Read-only content is mostly there**, sometimes better: tables, brackets, the Swiss chart, team pages, Start.
- **What is missing is nearly everything a person does:**
  - captains: time proposals, stand-ins, roster, availability, team name and logo;
  - casters: notes, fields, topics;
  - analysts: ban plan, simulator, cheat sheet;
  - visitors: AI rules assistant, notification settings, Pick'em save details, card collection.
- Many small **facts** are also missing: tooltips that explain a number, tie-break scores, form in tables, casters in Terminarz, OpenDota links, smurfs, draft penalties, a Google Calendar link.

The prototype cannot do the actions, since it has no server. That is fine for choosing a navigation, but it must not set the scope of the real pages.

## Owner's choices from the prototype (2026-12-21)

- Page transition: **Mgła** (`fx=mgla`).
- Team change on Drużyny: **Herb** (`swap=crest`).
- Wiosenna's Terminarz shows match days as on the live site (a month-grouped day strip, several day columns side by side), not columns of five, made to fit the design (`NAVIGATION.md` section 9).
- Pick'em and Fantasy get their own place in the side navigation when switched on.

All of it is written down in [NAVIGATION.md](../NAVIGATION.md) (S12d). Each package that builds a page (`ROADMAP.md` WP-09b to WP-10) names its rows here; before its step is pasted, the owner writes "drop" (or "later") in the Owner column of the rows not wanted, and an empty row is built.
