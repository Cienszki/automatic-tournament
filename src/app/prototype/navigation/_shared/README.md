# How to write a navigation design (WP-69)

A design decides what is always visible, how you move, and what depth looks like. Everything else is here: the data at a moment of the season, the addresses, the router, every screen, the theme, the picker. Import from `_shared/`; change nothing outside your own folder except the two lines named below.

## Run it

```
set NEXT_PUBLIC_UPLOAD_BUCKETS=tournament-tracker-f35tb.firebasestorage.app
npm run dev:local -- --port 3110
```

When a shared server already runs on 3110 (several designs built at once), use it and start none. Start it from a path with an upper-case `C:\`. Never run a plain `next dev` or `next build`: `.env.local` holds production secrets. In PowerShell, run it through `cmd /c "..."`, because PowerShell 5.1 swallows the `--`. Only one server at a time can hold `.local/pglite`.

Open `http://localhost:3110/prototype/navigation` for the index, or a design: `/prototype/navigation/teams?v=3&t=wiosenna&s=matchday&u=captain`. `?v=0` is the bare design: every place as a link, and a pane of any width (`&w=360`; `&only=1` hides its bar; `&at=40` is the season at 40% of its length).

## Your folder

`_designs/vN-name/index.tsx`, default export, a client component without props. It draws the whole page except the background, the picker and the "?" sheet.

```tsx
'use client';
export default function Broadcast() {
  const { place } = useNav();
  const ref = useFocusOnMove<HTMLElement>();
  useEscapeUp();
  usePickerCorner('top-right', 12, 60);
  return (
    <DesignMessages ns="v3" messages={pl}>
      <div className="grid h-dvh grid-rows-[64px_minmax(0,1fr)]">
        <TopBar />
        <main ref={ref} className="min-h-0"><PlaceScreen place={place} /></main>
      </div>
    </DesignMessages>
  );
}
```

Then change two lines (and the highest design number, `LAST_DESIGN` in `choice.ts`, for a new one): your entry in `_designs/registry.ts` (name, sentence, `picture: import of a file in your folder`) and in `_designs/load.tsx` (`3: dynamic(() => import('./v3-broadcast'))`).

- Text: `_designs/vN-name/pl.ts`, through `<DesignMessages>` and `useTranslations('v3')`. Text that exists here: `t('places.schedule')` from `_shared/text`.
- `card-game` and `caster` bring their own full-window frame (`position: fixed`, z 60). Draw nothing over them.
- z-index: background 0, design 1 and up, card game and caster 60, picker on top of everything.

## v10's side navigations

v10 "Klasyka z boku" draws v9's pages with a column on the left, chosen by `?side=N` (the picker's "Boczna nawigacja"). A variant is one file in `_designs/v10-klasyka-z-boku/sides/` plus a line in `sides/index.ts`; it imports from `kit.ts` only and draws the navigation model of `v9-klasyka/navigation.tsx`. 3 to 12 are quick inspiration sketches (WP-73), one idea each, not polished:

1. Lista: the logo, search, the places with icons and the current place's items nested under it; folds to icons.
2. Szyna: a narrow rail of icons with words; a place's items in a panel beside it on hover.
3. Dok: a floating, rounded, glassy panel with a gap around it; the current place's items as an accordion.
4. Drzewo: a full docs-style tree; every place expands to its items, several open at once, with guides.
5. Dwie kolumny: a Discord-like icon rail plus an always-open column with the current place's items.
6. Oś sezonu: a vertical timeline of the season's stages with dates and "tu jesteśmy"; the places below it.
7. Herby: team first; the places as a row of icons, then every team's crest, the visitor's own team pinned.
8. Magazyn: editorial; big numbered uppercase words, a thick accent bar, one line of the current items.
9. Teraz: a scoreboard; live, today's or the next matches as cards on top, the places below.
10. Rozwijana: a 64 px icon rail that widens over the page on hover, with a pin to keep it open.
11. Szuflada: the page at full width, a thin strip with a menu button that opens a big drawer (Escape closes).
12. Zakładki: vertical folder tabs with upright words; the current tab joins the page.

13 to 22 (WP-74) follow the owner's rules for the side navigation (CLASSIC.md, "Round 4"): icons that never move, opening at once, no panel, and nothing the page already shows. They all draw the rail in `rail.tsx` (a 40 px slot 12 px from the left edge, and a word after it; only the words change) and set `selectors: true`, so Drużyny shows its team selector, Tabela its stage tabs and Statystyki its row (`v9-klasyka/Selectors.tsx`). 13 is v10's default. `&fill=32` repeats the teams to 32 in the team selector.

13. Rozwijana 2: opens on hover at once, the words over a soft fade of the page's colour; a pin.
14. Przesuwana: opens on hover and moves the page right to make room.
15. Pojedyncza: never opens; a hovered icon turns into its word in its place.
16. Wysuwka: never opens; a hovered icon's word slides out beside it, with a halo.
17. Zawsze słowa: icons and words in a reserved gutter from 1600 px; narrower, as 15.
18. Inicjały: first letters in a display font; the rest of each word appears on hover.
19. Pionowe słowa: upright words; a hovered word turns flat about its first letter.
20. Bieżąca: the current place shows its word; the others as 15.
21. Środek: the places in the middle of the window; the rail opens every word on hover.
22. Kaskada: as 13, the words coming in one after another.

23 to 33 (WP-75) follow round 5 (CLASSIC.md, "Round 5"), on the rail `Rail5` in `rail.tsx`: 24 px icons in 48 px slots in a 72 px column, Start as the organizer's logo (a trophy without one) that opens on hover into the inline logo (the name without one), clickable all over, search at the bottom above the account, no live element. 23 is v10's default. 29 to 33 mark each row with its distance from the hovered one (`data-d`, `--sd`, `--p`), written straight to the elements once a frame.

23. Pojedyncza 2: 15 corrected; the hovered icon turns into its word in 18's type.
24. Maska: a mask with an accent edge uncovers the word; condensed capitals.
25. Litery: the letters rise one after another; wide black capitals.
26. Ostrość: blur to sharp as the letters close up; a light serif.
27. Zamiana: the icon slides out, the word in, in one clipped box; an accent underline.
28. Dekoder: the word decodes from random signs in 150 ms; monospace.
29. Soczewka: the hovered word full, neighbours at 70 % and 45 %.
30. Dok słów: every word, sized and weighted by distance to the pointer.
31. Łuk: hovered big, neighbours smaller, fanned on an arc.
32. Reflektor: every word faint, the one under the pointer full and accent, a sliding light.
33. Bęben: a picker drum, neighbours turned away in perspective.
### Start's next-match card (WP-77)

`&moment=N` (the picker's "Karta meczu" in v10; v9 takes the parameter too) swaps Start's moment card for a redesign; 0 keeps the card. A redesign is one file in `_designs/v9-klasyka/moment/` plus a line in `moment/index.ts`. It gets Start's media, title, description and links row (`moment/kit.ts`) and composes the first screen with them, and it draws `useMoment()` (`moment/model.ts`): sign-ups, the draw, a live match with its game, the champion, or the visitor's own or the season's next match. Quick inspiration, one idea each (CLASSIC.md, "Round 5c"):

1. Projekt: the designer's mock on the theme: a slashed panel, two team cards turned in 3D, the score big and italic, a hexagonal button, a bar with the game's kills.
2. Typografia: no card; a second column of type that answers the title, behind the description's accent rule.
3. Pasek: a broadcast lower third across the bottom of the first screen; the text takes the whole width.
4. Bilet: a ticket with an accent stub that carries the date as a poster does.
5. Rozkładówka: the two teams large either side of the title and description; a kicker line above the title.
6. Linia: one line of type under the links row, set off by a thin rule.
In-page selectors and Terminarz (WP-76, CLASSIC.md "Round 5b"). With a side that has `selectors`, v10's pages carry their own selectors on a computer (a phone keeps v9's). Tabela's stages are folder tabs (`v9-klasyka/FolderTabs.tsx`: `Folder` is the tabs and the panel they join, `FolderTabs` the tabs alone; `rows`, `scroll`, `fill`, groups). Drużyny has six team selectors, chosen by `&teams=N` (the picker's "Wybór drużyny", 1 by default; `v9-klasyka/TeamSelectors.tsx`), and Terminarz five layouts, chosen by `&sched=N` (the picker's "Terminarz", 1 by default; `v9-klasyka/ScheduleLayouts.tsx`), all with the rounds as folder tabs:

- Drużyny: 1 Pasy (the band is the selector, one slanted stripe per team, the chosen one widens into the team's panel), 2 Zakładki (folder tabs, two rows for many teams), 3 Karuzela (crests that shrink with distance from the centre; arrows, wheel, drag), 4 Siatka w pasie ("Zmień drużynę" opens every crest over the band), 5 Boczna lista (a list beside the team, the chosen row joining its panel), 6 Dok (one row in table order, magnified under the pointer).
- Terminarz: 1 Wypełnij (rows share the window's height), 2 Dni (columns by day or start time), 3 Hit rundy (the round's key match large, the rest beside it), 4 Karty (two-up cards in the teams' colours with diagonal edges), 5 Plakat (a centred fixtures poster).

## Places (`places.ts`)

`Place` is a union: `start, tables, group(id), bracket, swiss, lan, schedule(unit?), match(id), teams, team(id), player(team, id), stats, stats-advanced, stats-page(id), prep(pair?), cards, card-game, pickem, fantasy, rules(section?), prizes, privacy, account(tab), signin, notifications, caster, admin, editions, unknown`. Ids are readable slugs (real ids work too). **Entities carry their place:** `team.place`, `player.place`, `match.place`, `group.place`, `unit.place`, `record.place`, `story.place`. Never build a path by hand.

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
| `useNav()` | `place`, `go(place, {replace, query, keepQuery})`, `href(place)`, `back()`, `forward()`, `up()`, `query(key)`, `setQuery({key: value or null}, {push})`, `previous`, `direction` (`first, deeper, up, across, back, forward`), `moves` (a key for transitions), `choice` (v, t, s, u, on), `choose(change, to?)` |
| `<PlaceLink to={place}>` | a real link: middle click and copy work, a plain click asks no server; `aria-current` when it is here |
| `useEscapeUp(enabled?)` | Escape goes up; ignored in fields and when something called `preventDefault` |
| `useShortcuts([{keys, label, run}], deps?)` | one key or two in a row (`'g t'`); `?` opens the sheet; ignored in fields |
| `useFocusOnMove()` | ref for your `<main>`: after a move the screen's heading gets the focus |
| `useReducedMotion()` | the visitor's setting |

A move is `history.pushState`; only another tournament asks the server. Your own state that a shared link should keep (an open panel, a scrubbed time) goes in the query through `setQuery`. Parameters `v t s u on side flow` are taken: `side` (a variant of a design's side navigation, v10) and `flow` (the places one under another, v9 and v10) are picker choices like the others, written only when chosen and kept on every move. A move drops your parameters unless `keepQuery`.

A design adds its own rows to the picker with `usePickerOptions([{ label, values: [{ value, text }], value, pick }])` (`picker.tsx`); several parts of a design may each add theirs.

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
| `units`, `unitIndex`, `unit(key)`, `unitOf(m)`, `days` | rounds, matchdays or days; every day with matches |
| `hasStats`, `dataset`, `model` | the stats hub's dataset and model of the games so far |
| `world` | the whole story (teams, every match with its true end, `events`): for timelines only, it knows the future |

Other hooks: `useNow(step)` (the moving clock in ms), `usePersona()`, `useMyTeam()`, `useHeadlines()` (5 to 12 one-liners with places), `useNotifications()`, `useFeatures()`, `useHeaderFont()`, `useIsLight()`, `useCallToAction()` (`pieces/links`: what this visitor should do now), `useAccountTabs()`.

Functions: `recordOf(season, 'kills')`, `records`, `newestRecord`, `bestOf`, `topPlayers(season, role, n)`, `leadersOf` (`season/numbers`); `search(season, query)` (`season/search`: grouped, without Polish marks); `words(ms, season.zone)` (`season/time`: time, weekday, date as words); `eloOf`, `chanceOf` (`screens/PrepScreen`).

## Screens (`screens/`)

`<PlaceScreen place title density />` draws any place. Every screen fills its box (give it a height: `min-h-0` in a grid or flex, or `h-full`), scrolls inside it, follows **its own width** and takes `title={false}` (you show the name) and `density="compact"`.

| Screen | Extra props | Made of |
|---|---|---|
| `StartScreen` (`StartCopy`) | | rebuilt, live `HeroVideo` |
| `TablesScreen`, `GroupScreen`, `SwissScreen`, `LanScreen`, `BracketScreen` | `views={false}` hides the Grupy/Playoffy or Swiss/Tabela/LAN links (`<TableViews>` if you place them) | rebuilt; Swiss is the live `FormatFlow`; brackets use the live layout |
| `ScheduleScreen` (`UnitStrip`) | `unit`; `live={false}` hides the line of what is on; `strip={false}` hides the strip of steps; `heading={false}` hides the step's name and its played count; `column` the narrowest day column | rebuilt in the live look; the step is in the address |
| `MatchScreen` | | rebuilt (the live window reads Firestore) |
| `TeamsScreen`, `TeamScreen`, `PlayerScreen` | `band={false}` only the wall; `wall` crests above a team; `roster={false}` | rebuilt in the live look |
| `StatsScreen`, `StatsAdvancedScreen`, `StatsPageScreen` (`Rankings`) | | **live**, at the moment; Rankingi rebuilt |
| `PrepScreen` (`Lanes`, `VersusBand`) | `pair` | rebuilt, from the season's data |
| `CardsScreen`, `CardGameScreen` | | live cards and game, our own lobby |
| `PickemScreen`, `FantasyScreen` | | rebuilt; picks stay in the browser |
| `RulesScreen`, `PrizesScreen`, `PrivacyScreen` | `section` | rebuilt; privacy is the live text |
| `SignInScreen` (`SignInButtons`), `AccountScreen`, `NotificationsScreen` (`NotificationList`) | | rebuilt; signing in switches `u` |
| `CasterScreen`, `AdminScreen`, `EditionsScreen`, `NotFoundScreen` | | rebuilt; caster has its own frame |

## Pieces (`pieces/`)

`basics`: `Pane`, `useBox`, `ScreenTitle`, `Label`, `Empty`, `FitText` (shrinks, never cuts), `TeamCrest`, `PlayerAvatar`, `HeroIcon`, `HeroWide`, `Form`, `LiveDot`, `LiveBadge`. `matches`: `MatchRow`, `MatchLine`, `LiveScore`, `useLiveGame`, `useSideName`, `Countdown`, `untilText`, `clockText`, `MiniTable`, `RecordCard`. `team`: `CrestWall`, `TeamColor` (sets `--team`), `TeamBand`, `RosterList`, `TeamMatches`, `TeamStyle`, `PlayerPanel`, `HeroStrip`, `RoleIcon`, `scoreOf`. `GroupTable`: `PlainTable`, `FullTable`, `Crossbox`, `groupColor`. `links`: `TournamentLogo`, `SocialLinks`, `useSocialLinks`, `Sponsors`, `HeroButtons`, `PrimaryLink`, `PrimaryButton`, icons. `HeroMedia` (`mediaOnly`; `align="center"`: a logo and its promo meet in the middle), `BackgroundLayer` (already on the page; `variant` moves the lights).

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
- A match of a bracket may have no teams yet: use `useSideName(match, side)` for "Zwycięzca U2A".
- Before the draw there are no groups, matches or stats: every screen says so itself, and your frame must not show an empty live strip.
- `season.team(null)` is `null`; ids of teams not signed up yet resolve to nothing.
- Copy rules: sentence case, "drużyna", Dota terms in English, plurals through ICU.
- The picker sits bottom right. If your phone bar is there, call `usePickerCorner`.
