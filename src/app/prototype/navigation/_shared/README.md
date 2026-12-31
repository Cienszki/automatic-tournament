# The navigation prototype (WP-69 to WP-79)

One prototype of the tournament's navigation, v10 "Klasyka z boku", drawn on the real tournaments at a chosen moment of their season. The owner chose it on 2026-12-18 out of eleven designs and their variants, and WP-79 removed the rest (docs/overhaul/prototypes/navigation/CLASSIC.md, "Decision"). The owner keeps changing it, so it stays a working prototype. The data at a moment of the season, the addresses, the router, every screen, the theme and the picker are in `_shared/`; the frame and its pages are in `_designs/`.

## Run it

```
set NEXT_PUBLIC_UPLOAD_BUCKETS=tournament-tracker-f35tb.firebasestorage.app
npm run dev:local -- --port 3110
```

Start it from a path with an upper-case `C:\`. Never run a plain `next dev` or `next build`: `.env.local` holds production secrets. In PowerShell, run it through `cmd /c "..."`, because PowerShell 5.1 swallows the `--`. Only one server at a time can hold `.local/pglite`.

Open `http://localhost:3110/prototype/navigation` (Start of PDL S2 in its season, for a guest) or any place: `/prototype/navigation/teams?v=10&t=wiosenna&s=matchday&u=captain`. Every address opens v10, with or without `?v`. An old address that names another design or a removed variant (`&side`, `&teams`, `&sched`, `&moment`) opens it too, and those parameters are ignored. `&fill=32` repeats the teams up to 32 in Drużyny's stripes, for screenshots of a large tournament.

## What v10 is

v10 draws the pages of Klasyka (`_designs/v9-klasyka/`: the frame and the content components; the folder keeps its name from v9, whose top bar is gone) with the navigation in a column on the left. `_designs/v10-klasyka-z-boku/index.tsx` renders `<Klasyka side={…} />`, and `_designs/load.tsx` loads it in its own chunk. The pieces the owner chose are fixed in code:

- **Side navigation 23 "Pojedyncza 2"** (`v10-klasyka-z-boku/rail.tsx`, `rail.css`, `sides/Single2.tsx`): a 72 px column of 24 px icons in 48 px slots that never opens; only the hovered icon turns into its word, in its own place. Start is the organizer's logo (a trophy without one) and, on hover, the tournament's inline logo (its name without one), clickable all over. Search is at the bottom above the account; there is no live element. The current page's icon is filled in the accent colour, and one accent bar at the screen's edge slides from place to place (Start's logo gets it too). A caster gets the caster's corner (a microphone) after the places, as a team member gets Moja drużyna. The rail draws the navigation model of `v9-klasyka/navigation.tsx`.
- **One selector, the folder tabs** (WP-80): Terminarz's rounds or days, Tabela's stages, Statystyki's categories and, in a second row, the current category's pages. The frame draws them (`PageTabs`, `usePageTabs` in `v9-klasyka/Selectors.tsx`; `FolderTabs.tsx`) at one fixed place, the top left of a centred page column (`.v9-col`, at most 1440 px before the large-window zoom) in which those pages stand, so moving between pages and tabs moves them by 0 px. No captions: every label says what it is. Many tabs scroll in one row with soft edges. Drużyny keeps its stripes.
- **Drużyny: "Pasy"** (`v9-klasyka/TeamStripes.tsx`): the band is the selector, one slanted stripe per team in its colour. The chosen stripe widens into the team's header; a team that is out or banned has a grey stripe. Skład, Mecze and Styl gry fill the rest of the window (`TeamColumns` measures the room): few matches show every game with both line-ups, many turn by pages. A player opens beside the line-up, on a phone over the page. The change of team is "Herb" by default (`&swap`). Invented statuses, PDL S2's MMR and smurf accounts: `fixtures/teams.ts`. A note on a number: `pieces/tip.tsx`.
- **Terminarz: "Plakat"** (`v9-klasyka/SchedulePoster.tsx`, WP-82): a step as a centred fixtures poster sized to the window, the steps as folder tabs over it, on a phone too (a container query picks its narrow form). Its title says what the tab does not (a round's dates, a calendar column's stage); each match carries its day, stage and format; a live match is the loudest row. Before the draw the season's calendar stands there (`ScheduleCalendar.tsx`).
- **Start's moment: "Typografia"** (`v9-klasyka/moment/Typografia.tsx`): no card, but a second column of type beside the title that answers "what now?" (sign-ups, the draw, a live match, the champion, the next match), from `moment/model.ts`.
- **Statystyki's Przegląd** (WP-91, `screens/overview/`) has three versions in the picker: `&x-stats=1` Scena, `2` Piątka, `3` Kolejka (`&kolejka=r3`, `po` or a week's Monday such as `2026-06-15` opens one round). `fixtures/renders.ts` holds where each hero's figure and face are in its picture.
- **The phone** (under 1024 px) keeps Klasyka's own bars: a top bar with the logo, search and the account, the places in a tab bar (the same words as the rail), the live element as a pill, the same folder tabs as a computer above Terminarz, Tabela and Statystyki, and the crests in Drużyny (`Phone.tsx`, `Teams.tsx`, `Schedule.tsx`). The picker's "Telefon" (`&phone=1` to `5`, WP-89) swaps those bars for one of five phone navigations made for the thumb (`v10-klasyka-z-boku/phone/`, one file each; `PhoneVariant` in `v9-klasyka/Frame.tsx`): Pasek, Arkusz, Pokrętło, Zakładki and Kafelki, the only one that floats. They change nothing on a computer.

The picker (bottom right) chooses the tournament (Turniej), the moment of its season (Moment), who is looking (Kto patrzy), the features forced on (Włączone), the phone's navigation ("Telefon", `&phone=`, written only when not 0), and "Przejście": how a page change moves (`&fx=`, `kierunek` by default, `kurtyna`, `glebia`, `kaskada`, `mgla`; `v9-klasyka/motion.ts`, `klasyka.css`). Each has a smaller version for a tab of the same page. The pages one under another ("Strony", `&flow=1`) are gone since WP-80; an old `flow=1` is ignored.

- Text: `v9-klasyka/pl.ts`, through `<DesignMessages ns="v9">` and `useTranslations('v9')`. Text shared by the screens: `t('places.schedule')` from `_shared/text`.
- `card-game` brings its own full-window frame (`position: fixed`, z 60). Draw nothing over it. `caster` is a page of the frame since WP-80 (`Content` draws `CasterScreen`).
- z-index: background 0, the design 1 and up, card game 60, the picker on top of everything.
- View Transitions: the page and its tabs are the group `v9-main` (`.v9-scene`), the tabs `v9-band`, the rail `v9-rail` (never animated). Class names of the frame (`v9-scene`, `v9-col`, `v9-tabsband`, `v9-wipe`) must not be reused by a page.

## Places (`places.ts`)

`Place` is a union: `start, tables, group(id), bracket, swiss, lan, schedule(unit?), match(id), teams, team(id), player(team, id), stats, stats-page(id), prep(pair?), cards, card-game, pickem, fantasy, rules(section?), prizes, privacy, account(tab), signin, notifications, caster, admin, editions, unknown`. Ids are readable slugs (real ids work too). **Entities carry their place:** `team.place`, `player.place`, `match.place`, `group.place`, `unit.place`, `record.place`, `story.place`. Never build a path by hand.

| Function | What |
|---|---|
| `parsePath`, `pathOf`, `samePlace` | path and place |
| `parentOf`, `depthOf`, `sectionOf` | what Escape goes up to; 0 to 3; what a menu marks |
| `titleOf(season, place)`, `exists`, `nearest`, `canonical` (`season/resolve`) | name; is it there; nearest that is |
| `siblingsOf`, `neighbours` (`season/resolve`) | teams by rank, players of a team, matches of a day, stats pages of a group, groups, rounds |
| `sections(season)` (`season/search`) | every menu place this tournament has now, with its name ("Dywizje", "Grupy", "Tabela") |
| `statsPages(season)` (`season/resolve`) | the 23 stats pages |

## Moving (`nav.tsx`)

| Name | What |
|---|---|
| `useNav()` | `place`, `go(place, {replace, query, keepQuery})`, `href(place)`, `back()`, `forward()`, `up()`, `query(key)`, `setQuery({key: value or null}, {push})`, `previous`, `direction` (`first, deeper, up, across, back, forward`), `moves` (a key for transitions), `choice` (t, s, u, on, fx, phone), `choose(change, to?)` |
| `<PlaceLink to={place}>` | a real link: middle click and copy work, a plain click asks no server; `aria-current` when it is here |
| `useEscapeUp(enabled?)` | Escape goes up; ignored in fields and when something called `preventDefault` |
| `useShortcuts([{keys, label, run}], deps?)` | one key or two in a row (`'g t'`); `?` opens the sheet; ignored in fields |
| `useFocusOnMove()` | ref for your `<main>`: after a move the screen's heading gets the focus |
| `useReducedMotion()` | the visitor's setting |

A move is `history.pushState`; only another tournament asks the server. Your own state that a shared link should keep (an open panel, a scrubbed time) goes in the query through `setQuery`. Parameters `v t s u on fx phone` (and the old `flow`) are taken: `v` is always written as 10, and `fx` (the transition) and `phone` (the phone's navigation) are picker choices like the others, written only when they are not the default and kept on every move. A move drops the page's own parameters unless `keepQuery`.

The frame adds its own row ("Przejście") to the picker with `usePickerOptions([{ label, values: [{ value, text }], value, pick }])` (`picker.tsx`); several parts of the design may each add theirs.

## The season at its moment (`context.tsx`, `season/`)

`useSeason()` is the tournament at the picker's moment. Nothing on it knows the future. It is recomputed only when an event passes (a game ends). `useSeasonAt(ms)` gives any other moment; `<SeasonAt at={ms}>` shows everything below it at that moment with a frozen clock. Tables, matches and the rest of the cheap part take under 3 ms for a new moment and nothing for a repeated one (kept per gap between events); `season.model` takes 5 to 15 ms more, so do not read it while the visitor drags.

| On `season` | What |
|---|---|
| `now`, `phase` (`registration, draw, stage, bracket, over`), `phases`, `span`, `registrationOpen`, `registration`, `drawn`, `stageOver` | where we are; the chapters with dates |
| `has` | `swiss, lan, bracket, divisions, groups, pickem, fantasy, cards, prizes, rules, trailer, otherEditions` |
| `teams` (best first), `signedUp`, `team(id)`, `players`, `player(team, id)`, `persona(u)` | people |
| `matches`, `match(id)`, `live`, `liveMatch`, `liveGame(m)`, `upcoming`, `nextMatch`, `results`, `lastResults(n)`, `today`, `matchesOn(ms)` | matches |
| `matchesOf(team)`, `nextOf(team)`, `lastOf(team)`, `h2h(a, b)`, `resultFor(m, team)`, `recordOfTeam`, `streakOf`, `opponent(m, team)`, `slot(m, 'a')` | about a team or a side |
| `tables`, `table(group)`, `tableOf(team)`, `rankOf(team)`, `leader`, `movers` | tables; a row has place, points, played, wins, draws, losses, form, move |
| `bracket`, `champion`, `lan` | bracket matches with `nextWinner`, `feederA/B`; the LAN qualifier's view |
| `units`, `unitIndex`, `unit(key)`, `unitOf(m)`, `days` | rounds or matchdays, or an MMR-limited calendar's columns of five matches (`units.ts`; `unit` also takes an old day key); every day with matches |
| `hasStats`, `dataset`, `model` | the stats hub's dataset and model of the games so far |
| `world` | the whole story (teams, every match with its true end, `events`): for timelines only, it knows the future |

Other hooks: `useNow(step)` (the moving clock in ms), `usePersona()`, `useMyTeam()`, `useHeadlines()` (5 to 12 one-liners with places), `useNotifications()`, `useFeatures()`, `useHeaderFont()`, `useIsLight()`, `useCallToAction()` (`pieces/links`: what this visitor should do now), `useAccountTabs()`.

Functions: `recordOf(season, 'kills')`, `records`, `newestRecord`, `bestOf`, `topPlayers(season, role, n)`, `leadersOf` (`season/numbers`); `search(season, query)` (`season/search`: grouped, without Polish marks); `words(ms, season.zone)` (`season/time`: time, weekday, date as words); `eloOf`, `chanceOf` (`screens/PrepScreen`).

## Screens (`screens/`)

`<PlaceScreen place title density />` draws any place. Every screen fills its box (give it a height: `min-h-0` in a grid or flex, or `h-full`), scrolls inside it, follows **its own width** and takes `title={false}` (you show the name) and `density="compact"`.

| Screen | Extra props | Made of |
|---|---|---|
| `StartScreen` (`StartCopy`) | | rebuilt, live `HeroVideo` |
| `TablesScreen`, `GroupScreen`, `SwissScreen`, `LanScreen`, `BracketScreen` | `views={false}` hides the Grupy/Playoffy or Swiss/Tabela/LAN links (`<TableViews>` if you place them) | rebuilt (WP-83): standings with place, crest, name, the numbers under their names and the line of who goes on (`season/tables.ts`); every group side by side; the LAN qualifier stage by stage; before the draw the format with empty tables; Swiss is `SwissChart` (fits the page, round by round on a phone); brackets left to right from `season/bracket.ts`, no codes |
| `ScheduleScreen` (`UnitStrip`) | `unit`; `live={false}` hides the line of what is on; `strip={false}` hides the strip of steps; `heading={false}` hides the step's name and its played count; `column` the narrowest day column | rebuilt in the live look; the step is in the address |
| `MatchScreen` | `context={false}` leaves out where the match stands and its live state, for a frame that shows them | rebuilt (the live window reads Firestore) |
| `TeamsScreen`, `TeamScreen`, `PlayerScreen` | `band={false}` only the wall; `wall` crests above a team; `roster={false}` | rebuilt in the live look |
| `StatsScreen`, `StatsPageScreen` (`Rankings`) | | **live**, at the moment; Rankingi rebuilt |
| `PrepScreen` (`Lanes`, `VersusBand`) | `pair` | five versions of the live tool (`screens/prep/`), see below |
| `CardsScreen`, `CardGameScreen` | | live cards and game, our own lobby |
| `PickemScreen`, `FantasyScreen` | | rebuilt; picks stay in the browser |
| `RulesScreen`, `PrizesScreen`, `PrivacyScreen` | `section` | rebuilt; privacy is the live text |
| `SignInScreen` (`SignInButtons`), `AccountScreen`, `NotificationsScreen` (`NotificationList`) | | rebuilt; signing in switches `u` |
| `CasterScreen`, `AdminScreen`, `EditionsScreen`, `NotFoundScreen` | | rebuilt; caster draws in the frame (WP-80) |

## Pieces (`pieces/`)

`basics`: `Pane`, `useBox`, `ScreenTitle`, `Label`, `Empty`, `FitText` (shrinks, never cuts), `TeamCrest`, `PlayerAvatar`, `HeroIcon`, `HeroWide`, `Form`, `LiveDot`, `LiveBadge`. `matches`: `MatchRow`, `MatchLine`, `LiveScore`, `useLiveGame`, `useSideName`, `Countdown`, `untilText`, `clockText`, `MiniTable`, `RecordCard`. `team`: `CrestWall`, `TeamColor` (sets `--team`), `TeamBand`, `RosterList`, `TeamMatches`, `TeamStyle`, `PlayerPanel`, `HeroStrip`, `RoleIcon`, `scoreOf`. `GroupTable`: `StandingsTable` (any rows and columns, its lines, `row` height), `GroupStandings`, `groupColumns`, `TableHeading`, `Crossbox`, `groupColor`, `dash`, `signed` (styles in `screens/tables.css`). `links`: `TournamentLogo`, `SocialLinks`, `useSocialLinks`, `Sponsors`, `HeroButtons`, `PrimaryLink`, `PrimaryButton`, icons. `HeroMedia` (`mediaOnly`; `align="center"`: a logo and its promo meet in the middle), `BackgroundLayer` (already on the page; `variant` moves the lights). `casters`: `useCasters`, `useCastingChanges`, `useCastable` (what a match offers a caster: "Castuj" or the corner).

## Panes

Inside `<Pane>` (and every screen) `sm: md: lg: xl: 2xl: max-lg: min-[480px]:` mean **the pane's width**, not the window's: `cq-script.ts` rewrites the page's own style sheets before the first paint. Outside a pane they mean the window, as usual. Write your own frame with window breakpoints, and wrap anything that should follow a panel's width in `<Pane>`. Container units (`cqi`) work inside. Above 1900 px a screen is drawn larger (CSS `zoom`), as the live site does.

## Colours

Never a fixed colour for text or surfaces. These hold on both themes:

| Variable | For |
|---|---|
| `--ink`, `--ink-title`, `--ink-heading` | text; big titles; headings (Wiosenna: crimson) |
| `--ink-muted` | secondary text (Wiosenna's is nearly as dark as `--ink`) |
| `--mark` | winners and lit things as text |
| `--accent` | fills, underlines, focus; **not** small text on a dark theme (PDL's crimson is too dark): use `--mark` |
| `--accent-wash`, `--wash` | selected; hovered |
| `--line`, `--line-strong` | hairlines |
| `--surface` | an opaque panel (with `--ink` on it) |
| `--win`, `--loss`, `--live` | fixed meanings, use as marks; as small text on the light theme their contrast is low |

White text belongs only on `--accent`, on `#0b0b10` bands and on hero art. Headings: `h1` to `h6` and any class with `font-logik` get the theme's heading font by themselves; Wiosenna's is very wide, so use `FitText` for names in headings. The old `--tournament-*` variables work too. `useIsLight()` when a texture must differ.

## Motion and speed

- A move must show something within 100 ms: all data is in memory, so nothing may wait. Do not `await` anything before drawing.
- Animate `transform` and `opacity` only. No width, height, top, left, filter or box-shadow animation; no layout reads in a loop; at most one `backdrop-filter`.
- Mount the new screen at once and animate its wrapper. Do not keep more than two screens mounted.
- Respect `prefers-reduced-motion` (`useReducedMotion`, or the media query in CSS).
- Screens enter with a 220 ms rise (`.nav-in`). If your own transition replaces it, set `[&_.nav-in]:animate-none` on your wrapper.

## Gotchas

- Do not import `firebase`, `useAuth`, `ScheduleSection`, `TeamsSection`, `InlineDivisionView`, `MirroredPlayoffBracket`, `MatchDetailModal`, `P2Briefing`: they read Firestore.
- Server and browser must agree on the first paint: no `Date.now()`, `Math.random()` or `window` while rendering. Use `useNow()`; read `localStorage` through `useKept` (`kept.ts`).
- A live match ends if you leave the page open: the clock runs. Pick the state again in the picker to rewind it.
- Invented things live in `fixtures/` only: the moments, who the visitor is, live kills, the end of PDL S2 (rounds, LAN) and PDL S1 (bracket) with their games. `match.invented` marks them.
- A match of a bracket may have no teams yet: use `useSideName(match, side)` for "Zwycięzca półfinału". Round names and where a match stands: `roundName`, `roundOf`, `matchContext` (`season/rounds`), plain Polish, never a code.
- Before the draw there are no groups, matches or stats: every screen says so itself, and your frame must not show an empty live strip.
- `season.team(null)` is `null`; ids of teams not signed up yet resolve to nothing.
- Copy rules: sentence case, "drużyna", Dota terms in English, plurals through ICU.
- The picker sits bottom right; the frame lifts it above the phone's tab bar with `usePickerCorner`.

**Przygotowanie do meczu (WP-98).** A page of its own over the whole window: no tabs of Statystyki, not in the navigation; its ways in are Przegląd, a match, my team, the schedule and the search. `x-stats-prep`: 1 Odprawa, 2 Pulpit, 3 Pasy (chosen by the owner, the default: Gracze, Ich drafty, Plan, Draft, Ściąga as a chain of steps with "Dalej"), 4 Oś draftu, 5 Ekran draftu; a phone has one shorter page for all. The maths is the live tool's own (`src/components/draft-prep`, `src/lib/draft-prep`), not copied: `screens/prep/feed.tsx` gives it the season's teams, `base.tsx` the hooks, `parts.tsx` the pieces every version is put together from. Its data comes from the public site through `/prototype/navigation/prep-feed/[what]`, which only reads, only the listed names, and answers 404 outside development. The second stand-in of a team is an invented one, so that a pending stand-in can be seen.

**Heroes that come and move (WP-98).** `screens/overview/heroMotion.tsx`: the picker's "Wejście bohatera" (`x-hero-in`: Obecne, Mgła, Z cienia, Teleport) and "Ruch bohaterów" (`x-hero-move`). The loops are Valve's `videos/dota_react/heroes/renders/<hero>.webm`; small copies (720 px, about 0.6 MB each, 93 MB in all) are read from `public/prototype-heroes`, which is not in git, and Valve's own file is used where one is missing. `mist.ts` is the "mgła" of a choice made inside a page; `late.tsx` loads a page's code ahead, so a page change always has a page to draw.
