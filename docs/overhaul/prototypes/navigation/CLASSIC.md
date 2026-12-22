# Klasyka: the navigation to build (v9)

The owner's direction of 2026-12-16, after playing with the eight prototypes and twenty sketches: one calm, classic navigation that feels like a premium, finished product. It is built as design `v9` of the navigation prototype, on its shared part (`src/app/prototype/navigation/_shared`), and will later be rebuilt for real, so the bar is "looks and feels finished", not production hardening.

**The idea:** five places that never move, a second row made of each place's own content, and one small live element that always knows what matters now.

## Frame on a computer

```
[mark ▾]  Start  Terminarz  Tabela  Drużyny  Statystyki        (● Na żywo 1:0)  ⌕  (avatar)
────────────────────────────────────────────────────────────────────────────────────────
 second row = this section's own index (crests / days / groups / stats categories)
```

- **Header, about 56 px**, solid on the theme's surface, one hairline below. The five words in the tournament's heading font; a thin underline under the current word slides to the next one on a move. The header shrinks a little on scroll (to about 44 px) and never hides.
- **Five places, always the same five words**: Start, Terminarz, Tabela, Drużyny, Statystyki. The words never change by state; what changes is where each opens (in the playoffs "Tabela" opens on the bracket; in Swiss on the Swiss view; a league on its divisions).
- **The second row is each section's index, made of its content:**
  - Drużyny: a row of every crest (with the team name on hover/focus). Choosing a crest opens that team; moving to another crest keeps the open tab (Skład, Mecze, Styl).
  - Terminarz: the strip of days or rounds; today (or the current round) marked, with the neighbours either side.
  - Tabela: Grupa A · Grupa B · Playoffy · LAN (whatever the format has).
  - Statystyki: Przegląd · Rekordy · Gracze · Drużyny · Bohaterowie · Zagraj (the card game, Pick'em and Fantasy when switched on, Dotadle, the quizzes) · Przygotowanie do meczu. A category lists its pages; every one of the 23 pages is two moves from anywhere.
  - Start has no second row.
- **The live element (top right) by state:** registration: "Zapisy · 3 dni" (opens registration in the account); season: "Następny mecz · pn 21:00" (opens that match); match day: "● Na żywo 1:0" in the live colour with both crests (two or more live: "2 na żywo" opens a small list); after the final: nothing. It is the only thing in the frame that changes by itself.
- **Search** (⌕, `/` or Ctrl+K): one field over the page; teams, players, heroes, matches ("Statek Bociarnia"), rounds or days, stats pages, rules sections. Results grouped, keyboard first. A typed question about the rules offers the rules assistant's answer (canned, from the rules text).
- **Avatar** (or "Zaloguj się" for a guest): the notification dot sits on it. Menu: Mój profil; Moja drużyna (Mecze, Skład, Dostępność); Zapisy (registration open and no team); Powiadomienia; Panel organizatora (organizer); Kącik castera (caster); Wyloguj. A captain's to-dos (lineup, availability) show as a dot.
- **Tournament mark ▾**: a small sheet with the description, Regulamin, Nagrody, Discord and socials, the sponsor, other editions (PDL S1 from PDL S2). Regulamin, Nagrody, Prywatność, socials, sponsor and editions are also in a compact footer.

## Start

A normal scrolling page (no snap sections).
- First screen: the tournament's hero (video or art, the theme's logo) with one **moment card** that answers "what now?": registration (register, countdown, the crests already in); season (next match: two big crests facing each other, countdown, Przygotowanie for captains); match day (the live match and score, Oglądaj); playoffs (the bracket path); finished (the champion).
- Below: a short "edition of the day": last results, a slice of the table, the record that fell, a team in form; then Discord, socials and sponsors. Every block is a door into its section; no "see more" buttons.
- Signed in as player or captain: one line "Twoja drużyna: vs KS Bystra, pn 21:00 · ustaw skład".

## Depth

- **Team**: a full page under the crest row, its own address.
- **Player**: a panel inside the team page, the team still visible, its own address.
- **Match**: a sheet over whatever you were on (Terminarz, a team, the bracket), its own address; Escape or Back closes it and you are exactly where you were. A shared match link opens the sheet over Terminarz.
- **Stats page**: a full page, its category in the second row, ← → to its neighbours.
- Back always restores scroll position and the selected tab or day. Every choice lives in the address.

## Phone

Its own design: a bottom tab bar with the same five places under the thumb (icon + word); a compact top bar (mark left, avatar right, search); the second rows become swipeable strips; the live element floats as a pill just above the tab bar (one tap away on every screen on match day); the match is a bottom sheet you drag down to close; on a team page a sideways swipe goes to the next team.

## Motion

Short (150 to 250 ms), quiet, only saying where things went: the underline slides to the new section and the content follows with a short fade and a slight move in that direction; a crest grows into the team's header band (View Transitions where available, a plain fade otherwise); the match sheet rises from the card you tapped; numbers count up only the first time. Nothing bounces. Reduced motion: instant.

## Polish

No loading screens (data is in memory; at most a 2 px line along the header if something takes longer than 150 ms). Small hover cards on team and player names (crest, record, next match) after a short delay. Tabular digits for every score and time. The organizer's theme carries everything (colours, fonts, background); nothing PDL-specific. Keys: `1` to `5` sections, `/` search, `←` `→` neighbours (teams, days, stats pages), `Esc` closes, `?` lists them. The owner's product rules in `docs/overhaul/BRIEF.md` hold: no box inside a box, each fact once, no explanatory text, Polish copy in sentence case.

## Corrections, round 2 (owner, 2026-12-17): v9 reworked, and v10 with a side navigation

The owner played v9 and read [START-REVIEW.md](START-REVIEW.md). Where the two disagree, this section wins.

**Ground rules from the owner.**
- Most visitors use 1920×1080, 2560×1440 or 3440×1440 (they are gamers), plus phones. Check every page at 1920×1080 and 3440×1440 and on a 390 px phone; 1366×768 is rare.
- The organizer chooses the hero media (any video, picture or logo), the colours and the description. Never design for one tournament's files:
  - the logo may not contain the tournament's name, so the title stays;
  - the description may stay all season, because it also advertises the Discord;
  - the accent may be any colour, so a winner is marked by the theme colour and the loser greyed out, never by "red".

### Frame

1. The inline logo is the link to Start. The word "Start" shows only when the organizer has no inline logo. There is no dropdown or tournament sheet under the logo.
2. The words are Terminarz, Tabela, Drużyny and Statystyki, plus:
   - "Gra karciana" when the organizer has the card game on (it moves out of Statystyki);
   - "Moja drużyna" for a visitor who has a team.

   The keys 1 to n follow this order.
3. The live element stays on every page except Start, where the moment card already says the same.
4. No footer.
   - Regulamin, and Nagrody when there are prizes, go into the links row on Start (item 7).
   - Prywatność goes into the account menu and the sign-in menu.
   - Previous editions, only when there are any, are a small "Poprzednie edycje" menu in the same links row.
5. **Moja drużyna** (proposal; the owner judges it): its own place for players and captains. It is the visitor's team page, with what's next on top, visible only to the team's members:
   - the next match: opponent, time, whether the time is confirmed, and the lobby on match day;
   - the captain's tasks (skład, dostępność), each with a deadline and a done or not-done state;
   - a link to the opponent's page.

   The avatar menu keeps the personal things: profile, Steam, notifications, privacy, sign out. On Start the "Twoja drużyna" line goes. "Moja drużyna" gets a dot while a task is open.

### Start

6. At 1920×1080 the first screen reads as one composed block: hero media, title, description, links row and moment card. Nothing is pinned to four corners around an empty middle. Keep 3440×1440 as good as it is now. The hero media is never clickable.
7. **The links row** sits directly under the description, on the first screen: the Discord button, Zwiastun, Regulamin, Nagrody (if any), Poprzednie edycje (if any) and the social icons. Sponsors come as a quiet row at the end of Start.
8. The moment card keeps its role. "Droga do finału" leaves the card: its wording and its pasted-on look are rejected. The idea moves into item 9.
9. **Etap turnieju** replaces the Tabela block. It is a full-width part of the page, not a card on top of it:
   - the stages of this tournament in order, with dates (for example Zapisy · Losowanie · Swiss, rundy 1–5 · Playoffy · Finał), with the current one marked;
   - under the stages, what matters now, by format:
     - Swiss: teams grouped by record (2–0, 1–1, 0–2…), with who is through and who is out;
     - groups: each group's leaders and the line that qualifies;
     - playoffs: the current round's pairs with scores, and the way to the final;
     - finished: the final placings 1 to 4;
     - a league table only when the format is a single table.
   - Plain Polish words, no "SF2".
10. **Ostatnie wyniki** stays (the owner likes it).
    - The rule: on a match day, that day's matches (live first, then upcoming, then finished). On other days, the 4 most recently finished matches, any stage, newest first (6 from 2560 px).
    - The winner gets the theme colour and the loser is greyed out.
11. "Rekord, który padł" becomes **Ostatnie rekordy**: the two or three newest records, each naming its match (teams, date) and opening it.
12. "Drużyna w formie" is deleted. The owner's reasons: it assumes too much from little data, and nobody cares which team is hot.
13. The sign-ups state stays as it is. The sign-up page gets a full redesign later, not in this pass.

### Terminarz

14. Laid out as on the live site:
    - rounds as large chips centred under the header, with the playoffs after them;
    - the current round open by default;
    - the chips are the heading: no separate "Runda 2" in a corner;
    - the selected round's dates under the chips;
    - large arrows right beside the chips (‹ R1 R2 … ›), not at the screen edges.

    No "Dziś" label and no "Rozegrane 3 / 6".

### Drużyny

15. The owner rejected v9's version. Laid out as on the live site:
    - a strip of crests with names;
    - `/teams` opens a team at once: your team if you have one, otherwise the first;
    - a header with crest, name, tag, record, games, win %, captain, next match and last series;
    - below it, Skład, Mecze and Styl gry side by side on a computer and stacked on a phone, with no tabs.

    The player panel and the crest-to-header motion stay. There is no index of cards.

### Statystyki

16. The owner likes it. The second row must not cover the content. Gra karciana leaves for its own place.

### Pages one under another (owner's question)

17. The picker gets a switch, "Strony: osobno / jedna pod drugą". With "jedna pod drugą":
    - the places stand one under another, and scrolling moves through them with no snapping;
    - the address and the marked word follow the place in view;
    - clicking a word scrolls smoothly to its place, and opening an address starts at it;
    - each place renders when it comes near;
    - a match or a player opens over the flow, as now.

### v10: the same with a side navigation

18. v10 "Klasyka z boku" has the same pages and reuses v9's content components rather than copying them. The navigation is a column on the left instead of the top bar:
    - the logo (Start) at the top, then search;
    - the places as a vertical list with icons;
    - under the current place, its second row as nested items: rounds, teams with crests, groups, stats categories;
    - the live element, and the account at the bottom.

    The column folds to icons on narrower screens; the phone is the same as v9.
19. The side navigation is one component fed by one shared navigation model (places, current place, nested items, live, account, keys) and chosen by `?side=N`. That way more variants can each be added as a single file; the owner wants about ten next.

## Round 3 (owner, 2026-12-17): v10 chosen, twelve side navigations

The owner keeps v10 "Klasyka z boku" over v9: the navigation goes in a column on the left. Before the proper build from scratch (S12d), WP-73 added ten more side navigations to v10, `?v=10&side=N`, as inspiration. They are quick sketches, one idea each, and are not meant to look or work perfectly.

1. Lista: the logo, search, the places with icons and the current place's items nested under it; folds to icons.
2. Szyna: a narrow rail of icons with words; a place's items in a panel beside it on hover.
3. Dok: a floating, rounded, glassy panel with a gap around it; the current place's items open as an accordion.
4. Drzewo: a full tree like a docs sidebar; every place expands to its items, several open at once, with guides.
5. Dwie kolumny: a Discord-like rail of round icons, and an always-open column with the current place's items.
6. Oś sezonu: a vertical timeline of the season's stages (Zapisy, Losowanie, Swiss or groups, Playoffy, Finał) with dates and "tu jesteśmy", each linking to its rounds; the places as a compact list below.
7. Herby: team first; the places as a row of icons, then a grid of every team's crest, the visitor's team pinned first.
8. Magazyn: editorial; big uppercase words numbered 01 to 0N, a thick accent bar on the current one, one small line of its items.
9. Teraz: a scoreboard; live matches with scores, or today's or the next ones, as cards on top; the places below.
10. Rozwijana: a 64 px icon rail that widens over the page when the pointer rests on it; a pin keeps it open.
11. Szuflada: the page at full width; a thin strip with a menu button opens a large drawer over the page, the places as big words with their items in columns; Escape closes it.
12. Zakładki: vertical folder tabs on the left edge with upright words; the current tab joins the page's surface.

## Round 4 (owner, 2026-12-17): only Rozwijana works; rules for the side navigation

Of the twelve side navigations the owner accepts only 10 "Rozwijana". Its faults became rules, and WP-74 built ten more variants on them (`?v=10&side=13` to `22`; 13 is now v10's default). All of them draw one shared rail (`v10-klasyka-z-boku/rail.tsx`).

1. **The small logo turns into the inline logo.** The small mark is the tournament's own mark (the organizer's only when the tournament has none). When the column opens it becomes the inline logo, anchored at the same left point.
2. **It opens at once.** No wait before opening, any animation at most about 120 ms, and the words are readable straight away. A short close delay (up to 150 ms) forgives a slipping pointer.
3. **Icons never move.** An icon is at the same place folded, open and in every frame in between. Icons sit at a fixed left offset in both states and are never centred; only the words change (clipped, faded, slid or turned), never the layout. The same holds for search, the live element and the account.
4. **Nothing that the page already shows.** No rounds, no stats categories, no teams, no table stages in the navigation. It holds only the logo (Start), search, the places (Terminarz, Tabela, Drużyny, Statystyki, Gra karciana, Moja drużyna when there is one), the live element and the account.
5. **No background and no divider.** No panel colour, no border, no shadow box: the icons and words stand on the page. Where open words would cover the page, each variant solves it its own way: moving the page, a reserved gutter, a soft fade of the page's own colour, or one word at a time with a halo.
6. **Ideas to explore:** an icon that turns into its word when hovered, only that one, so the column never needs to open; and no background.

Because of rule 4, two selectors moved into the pages:

- **Drużyny: a team selector at the top of the page.** Every crest is visible, the chosen team is lit, a click opens a team. It scales with the number of teams: up to 8 large crests with full names, up to 16 medium ones, beyond that a compact grid with short names (32 fit in two rows at 1920). v9 uses it too, in place of its crest wall. `&fill=32` repeats the season's teams to 32, for screenshots.
- **Tabela: a stage selector at the top of the page.** Its tabs come from the season's stages, the same list as v9's second row: Swiss, Tabela and LAN for a Swiss season; Grupy, each group and Drabinka for a group stage. The current stage is selected. Statystyki keeps its own row of categories above the page.

The ten variants:

13. Rozwijana 2: 10 corrected. The whole rail opens on hover, at once; the words appear beside icons that stay put, over a soft fade of the page's colour. Keeps the pin.
14. Przesuwana: opens on hover and the page moves right to make room (100 ms), so nothing is covered.
15. Pojedyncza: never opens. A hovered icon turns into its word in its own place, from the icon's left edge; the logo's mark turns into the inline logo the same way.
16. Wysuwka: never opens. A hovered icon stays and its word slides out beside it, straight on the page with a halo of the page's colour.
17. Zawsze słowa: from 1600 px the icons and words always stand in a reserved gutter; narrower, it behaves like 15.
18. Inicjały: no icons. Each place is its first letters in a display font ("Te", "Ta", "D"); on hover the rest of each word appears after them.
19. Pionowe słowa: no icons. Upright words reading bottom-up; a hovered word turns flat about its first letter.
20. Bieżąca: the current place always shows its word; the others turn into their words on hover, as in 15.
21. Środek: the places in the middle of the window, the logo at the top, the account at the bottom; the pointer on the rail opens every word at once.
22. Kaskada: as 13, but the words come in one after another from the top (16 ms apart) and leave in reverse.

## Round 5 (owner, 2026-12-18): Pojedyncza 2 and ten more rails

The owner likes 15 "Pojedyncza" a lot: only the hovered icon turns into its word. WP-75 builds on it. The rules of Round 4 still hold in full; these corrections come on top:

1. **Bigger icons.** 24 px icons in 48 px slots (12 px from the left edge, in a 72 px column).
2. **The word in 18's type.** The words take the text style of 18 "Inicjały": its display font, weight, size and letter-spacing. (18's span is set in the tournament's own body font, because a theme sets it on every span; 23 shows the same.)
3. **Start.** Folded: the organizer's logo when the organizer has one; otherwise a trophy. Opened on hover: the tournament's inline logo when it has one; otherwise the tournament's name in 18's type.
4. **The opened Start is clickable all over.** The opened logo or name is part of the link and takes the pointer while it shows, so its whole area (to its right end) opens Start; before, only the folded mark's square did.
5. **No live element.** The next match left the rail. Search sits where the live element was, at the bottom above the account; at the top there is only Start.

All of 23 to 33 (`?v=10&side=23` to `33`; 23 is v10's default) share this base (`rail.tsx`, `Rail5`): the same items, the same Start, search at the bottom, no live element, icons that never move, no background and no dividers, opening at once. Reduced motion leaves only fades.

23. Pojedyncza 2: 15 with the five corrections; the hovered icon turns into its word in 18's type.
24. Maska: the word is uncovered from the icon's edge by a moving mask led by a thin accent edge, which wipes the icon away; condensed upright capitals.
25. Litery: the word's letters rise into place one after another, 7 ms apart; wide black capitals.
26. Ostrość: the icon blurs away and the word comes into focus as its letters close up; a large, light serif.
27. Zamiana: in one clipped box from the slot's edge the icon slides out left and the word in from the right, and an accent line draws itself under it; the site's sans, set tight. (The hovered icon moves out of its slot here by design; its resting place does not change.)
28. Dekoder: the word decodes from random signs, left to right, in about 150 ms; monospaced capitals with an accent cursor.
29. Soczewka: the hovered word full, the words one row away at 70 %, two rows away at 45 %, the rest icons only.
30. Dok słów: the pointer on the rail shows every word, sized and weighted by its distance to the pointer, continuously, as in a Mac dock but for text.
31. Łuk: the hovered word big, the neighbours smaller, fanned out on a gentle arc to the right.
32. Reflektor: every word at about a third while the pointer is on the rail; the one under it full, larger and in the accent colour, with an accent light that slides with the pointer.
33. Bęben: a picker drum: the hovered word flat and full, its neighbours turned away above and below it in perspective.
## Round 5c (owner, 2026-12-18): the next-match card

The card's content is right, but on Start it "looks very out of place": it is the only bordered, shadowed box on a page of type standing on the surface (the title, the description behind its accent rule, the links row, the bands below). WP-77 built six redesigns as quick inspiration, `?v=10&moment=1` to `6` (the picker's "Karta meczu"; v9 takes the parameter too). Each says what the card says in every state (sign-ups, the draw, live with the score and the game, the next match, the visitor's own match with Przygotowanie, the champion with the final) and uses the theme's accent, surface and lines; a winner is lit, a loser greyed.

1. Projekt: the designer's mock on our tokens. A panel lifted a little off the surface with accent slashes; "Na żywo" and the stage on thin lines; two team cards turned 16° toward the middle with an accent edge and a dark plate for the name; the score big, heavy and italic; a hexagonal Oglądaj between two lines; a slim bar with the game's kills and gold lead (our stand-in for the mock's player line). Next match: the hour instead of the score. Champion: the champion's card lit, the finalist's greyed.
2. Typografia: no card. A second column of type that answers the title: the blocks' kicker, the teams and the score or hour in the title's face, a sentence in the description's colour, links in the links row's style, all behind the description's accent rule.
3. Pasek: a broadcast lower third. The title, description and links take the whole width; the moment is one band across the bottom of the first screen, on the lines and wash of Etap turnieju: an accent tab with the state, the teams either side of the score or hour, the action at the right edge.
4. Bilet: a ticket. An accent stub with the date as a poster shows it (weekday, the day large, the month), a perforation with notches, the teams, the hour and the countdown in the body; corners cut like the site's buttons, no shadow.
5. Rozkładówka: an editorial split. The two teams' crests large on either side of the title and description, the score beside each crest when live; a kicker line above the title says what and when. Sign-ups: the countdown on the left, the signed-up crests on the right.
6. Linia: the least there can be. One line of type under the links row, set off by a thin rule: the kicker, the teams, the hour or score, the date and countdown, the action.

## Round 5b (owner, 2026-12-18): page selectors and Terminarz

The owner's points:

1. **Folder tabs, but flat.** He loved side navigation 12 "Zakładki" (the current tab joins the page like the tab of a physical folder), but only with horizontal text. So it becomes the in-page selector: `FolderTabs` (`v9-klasyka/FolderTabs.tsx`). The current tab has the panel's colour, rounded top corners and a small inverse curve where it meets the panel; the other tabs sit a little lower and darker behind it. Many tabs wrap into rows, the row with the current tab in front; grouped tabs (Swiss rounds, then the playoffs) carry their group's name.
2. **Tabela:** WP-74's text tabs become folder tabs over the table's panel (PDL S2: Swiss, Tabela, LAN; Letnia: Grupy, each group, Playoffy).
3. **Drużyny: a team selector that fits 1 to 32 teams,** crests visible, the chosen team marked, one click to a team. Six variants, `&teams=N` (picker "Wybór drużyny", 1 by default; `&fill=32` to check 32). Variant 1 is the owner's own sketch.
4. **Terminarz is top heavy.** A round has about 6 matches (almost always at most 10), so today it is a short block at the top and empty below. Five layouts that fill the window, all with the rounds as folder tabs, `&sched=N` (picker "Terminarz", 1 by default). A match still opens its sheet; the rounds are not in the navigation.

Drużyny:

1. Pasy: no selector above; the band is one row of slanted stripes, one per team in its crest's colour with its name along the stripe; the chosen stripe widens (250 ms) into the panel with crest, name and record. Next match and last series move into a small card under the band. With many teams the stripes show the tag and a small crest, never narrower than 26 px.
2. Zakładki: folder tabs with crest and name (the tag beyond 16 teams), two rows from 9 teams, the chosen tab joining the team's panel.
3. Karuzela: a row of crests over the band, the centred one large, smaller with distance; arrows, the wheel, dragging and the arrow keys move it, a click or Enter opens a team.
4. Siatka w pasie: the band shows the team; "Zmień drużynę" in the band opens every crest in a grid over the band itself (not a modal); a pick or Escape closes it.
5. Boczna lista: a list of crests and names beside the team inside the page, scrolling on its own; the chosen row joins the team's panel like a tab.
6. Dok: one row of crests in table order with their places, magnified under the pointer like a dock; the chosen one has a lit dot.

Terminarz:

1. Wypełnij: one row per match, the rows sharing the window's height; crests sized to the row, the score or time in the middle, each side tinted in its team's colour.
2. Dni: columns of tall match cards by day (within one day by start time; one time for all, in up to three columns).
3. Hit rundy: the round's key match (on now, else the next to start, else the clash nearest the top of the table) as a large card in the teams' colours; the others in a list beside it that fills the height.
4. Karty: two-up cards in the teams' colours with a diagonal split and chamfered corners, as on Start; the rows share the height.
5. Plakat: a centred fixtures poster, the round's name large, the pairs under it sized to the window.

## Round 6 (owner, 2026-12-18): 23 stays; tabs like 12; the current page's mark

- **Navigation:** all of 24–33 are rejected; v10 keeps **23 Pojedyncza 2**.
- **Fonts belong to the organizer.** Every word on the page takes the tournament theme's font (the theme sets it). A design never picks its own typeface and never lists "it shows the organizer's font" as a flaw.
- **The picker's new rows were broken:** choosing Wybór drużyny, Terminarz or Karta meczu did nothing. `&teams`, `&sched` and `&moment` were missing from the router's reserved parameters, so the old value in the address overwrote the new one. Fixed in `_shared/nav.tsx`.
- **The folder tabs now follow 12 exactly**, laid flat.
  - There is no panel and no grey fill under the content: the page stays the page, at its own size and margins.
  - A line runs across the page under the tabs. The tabs stand on it, outlined and a little darker than the page.
  - The current tab is open at the bottom, so it runs into the page, and has an accent edge on top.
  - Tabela's screens get the full height again. The Swiss chart fills its pane's height, so inside a panel without a height it had shrunk by about 40%.
- **The current page in the rail** (the recommendation the owner accepted), with no fill behind the item:
  - its icon is in the accent colour and filled;
  - one accent bar sits at the screen's edge beside it and slides to the new place when the page changes.

## Decision (owner, 2026-12-18): the chosen version

The owner chose one combination, and WP-79 removed everything else from the prototype. What stays, at `/prototype/navigation` (every address opens it, with or without `?v=10`):

- the project v10 "Klasyka z boku": Klasyka's pages with the navigation in a column on the left;
- side navigation 23 "Pojedyncza 2", with round 6's current page: the icon filled in the accent colour, and the accent bar at the screen's edge that slides from place to place;
- Drużyny's team selector 1 "Pasy";
- Terminarz's layout 5 "Plakat", with the rounds as folder tabs;
- Start's next-match card 2 "Typografia";
- Tabela's stages as folder tabs (`StageFolder`);
- on a phone, Klasyka's own bars, as before.

The picker keeps Turniej, Moment, Kto patrzy, Włączone and Strony (osobno or jedna pod drugą). Its rows Projekt, Boczna nawigacja, Wybór drużyny, Terminarz and Karta meczu are gone, and old addresses that carry `&side`, `&teams`, `&sched` or `&moment` still load, with those parameters ignored.

Removed in WP-79: designs v0 (bare) and v1 to v8, v9 as a design of its own (its top bar), side navigations 1 to 22 and 24 to 33, team selectors 2 to 6, Terminarz layouts 1 to 4, and the next-match cards 0 (the old card), 1 and 3 to 6. The sections above stay as the history of how the choice was made. Every variant is still in git: the overhaul commit `bd00025a` (merge of WP-78) has all of them, for example `git show bd00025a:src/app/prototype/navigation/_designs/v10-klasyka-z-boku/sides/index.ts`, or a worktree at that commit to run them. The before-and-after screenshots are `docs/overhaul/screens/wp79-before-after.png`.

## Round 7 (owner, 2026-12-21, session S12p): polishing the chosen version

The owner chose **pages mode** ("jedna pod drugą" is gone) and agreed with most of the orchestrator's critique of every page. On top of it they asked for:

- the selectors never to move by a pixel between pages and subpages;
- Terminarz in MMR-limited tournaments to work as on the live site (columns of five matches, not one tab per day);
- no codes in the brackets ("SF1", "GF"), because the connecting lines already say where a winner goes;
- the team header in the live site's look (dark base, the crest's colours as a glow, a large faded crest), team switches with animation in a few versions, and names instead of tags where they fit;
- Drużyny without "Ostatnia seria" and with "Następny mecz" inside the Mecze list;
- Moja drużyna without "Strona drużyny" (the team's name links there);
- no hover cards, because they showed nothing new;
- page transitions in a few versions;
- Pick'em and Fantasy pages, and the caster's list for choosing matches back;
- "Poprzednie edycje" to open upwards at the bottom of the screen;
- a scroll indicator on Start, and a better "Ostatnie rekordy".

Statystyki's repeated items stay, because Przegląd is a hub that lures people into more. During sign-ups no page is empty: each shows its pre-season version (Terminarz the season's calendar, Tabela the format, Drużyny the teams signed up so far, Statystyki the previous edition and all-time records). Rule 5 holds everywhere: the winner in the accent, the loser greyed, never green or red. The phone uses the same pieces as the computer.

Built in six work packages (WP-80 to WP-85), all merged into `overhaul`. The sections below and these three notes describe them:

- **WP-81 Start.**
  - Both names in the next-match card share one size and never break inside a word, and other live matches are listed as "Również na żywo".
  - The first screen ends where "Etap turnieju" begins, with a chevron that fades after the first scroll.
  - In the Swiss stage every team stands in its record's column, seeded teams tagged.
  - "Ostatnie wyniki" shows the 4 latest results (6 from 2560 px) on days without matches.
  - "Ostatnie rekordy" is three plates, each with the hero's art, the value, the holder, the match and the record it beat.
  - "Poprzednie edycje" opens where there is room, and the phone shows the logo once.
- **WP-84 Drużyny and Moja drużyna.**
  - The header looks like the live site's and adds the captain and fantasy points.
  - Pasy has whole stripes, readable crests and full names where they fit, plus five team-change animations (picker "Zmiana drużyny", `&swap=`).
  - Ostatnia seria is gone and the next match is the first row of Mecze.
  - Roster numbers are labelled, the win rate per side is named, and the phone gets Pasy.
  - During sign-ups the page shows the teams signed up so far, with the places taken.
  - Moja drużyna is the team's desk: captain's tasks with deadlines, the next match, the line-up, availability and results.
- **WP-85 Statystyki, Gra karciana, Pick'em, Fantasy, caster.**
  - Przegląd is an open hub with no boxes, and during sign-ups it shows the previous edition and all-time records.
  - Gra karciana fills the window.
  - Pick'em and Fantasy are full pages modelled on the live site's.
  - The caster's corner is a page in the frame: claim a match, co-cast, give it up, "Twoje mecze", the stream link and the prep notes.

Open after round 7, for the owner (S12d; carried into `NAVIGATION.md` sections 12 and 14, question 47):

- **LAN bracket before the teams are known:** zoomed to fill the page (up to 2.6×), the four empty boxes look heavy.
- **Pick'em:** its left half is sparse. PDL S2's LAN of 4 gives only three baskets.
- **Phone:** the floating live pill covers content, and the tab bar's avatar overlaps a label.
- **Match sheet:** it now sits below the tabs instead of over them. Changing that is one CSS value.
- **Team header:** a flag crest (Team Poland) shows a pale rectangle as its watermark, as on the live site.
- **Duplicated code:** WP-82 (`season/rounds.ts`) and WP-83 (`season/bracket.ts`, `standings.*`) each name playoff rounds; keep one in the proper build.
- **Bracket addresses:** they still carry codes (`/matches/playoffs-sf1`, from `world.ts`).

## Round 7, WP-80 (2026-12-21): the frame and the selectors

- **Pages mode only.** "Jedna pod drugą" (`Flow.tsx`, the picker's "Strony", `&flow=1`) is removed; an old `flow=1` is ignored. The hover cards are removed: they showed nothing that was not already on screen.
- **One selector that never moves.** Terminarz, Tabela and Statystyki use the same folder tabs, drawn by the frame rather than by each page, at the top left of a centred page column (at most 1440 px wide before the large-window zoom). Those pages stand in the same column, so the line under the tabs spans exactly the page under it. Measured: the first tab sits at the same x and y on every page and every tab (165.9, 16.1 at 1920×1080; 720.7, 20.3 at 3440×1440; 16, 62 on a 390 px phone).
- **No captions.** Every label says what it is ("Runda 2", "Finały LAN", "wt 14 cze" for a day), and a new group starts after a gap with a short hairline, so no selector has a row that another lacks.
- **Statystyki** has two rows of the same tabs: the categories, then the current category's pages (a size smaller). Its arrows and "Rankingi >" are gone; ← and → still walk the pages. "Przygotowanie do meczu" is the last page of Drużyny, so every category has a second row and the page never jumps.
- **Many tabs** scroll in one row with a soft edge only on a side that has more; the wheel scrolls them; the current tab is brought into view only when it is not in view.
- **Light theme:** inactive tabs are a faint wash of the text colour instead of grey boxes.
- **Phone:** the same folder tabs replace Terminarz's chips and arrows and the second rows of Tabela and Statystyki. The tab bar uses the rail's words, so the card game is "Gra karciana" on both; a word on two lines keeps its icon level.
- **Rail:** Start (the logo) gets the same accent bar as the other places. A caster gets the caster's corner (a microphone) after the places, where a team member has Moja drużyna; the caster's corner is a page of the frame.
- **Page transitions,** picker "Przejście" (`&fx=`): Kierunek (default; the page comes from where the rail moved, below or above), Kurtyna (an accent edge sweeps across and leaves the new page), Głębia (the old page recedes, the new one comes forward), Kaskada (the title rises first, then the parts), Mgła (a cross-fade through a blur). Each is 250 to 450 ms and has a smaller version for a tab of the same page. The rail and the tabs never move; reduced motion is instant.

## Round 7, WP-82 (2026-12-21): Terminarz and the match sheet

- **MMR-limited calendar as on the live site.** Every dated match in date order, five to a column (`calendarColumns`, `MATCHES_PER_COLUMN`); a column's tab is its dates ("22–26 cze", "29 cze – 3 lip"), its address the day of its first match (`/schedule/2026-06-22`; a second column that starts the same day gets `-2`, an older day address opens the column holding that day). Terminarz opens on the column with the next or live match.
- **Plakat says each fact once.** The kicker over the title is gone. The title says what the tab does not: a round's dates ("20–26 października"), or for a calendar column its stage ("Faza grupowa", "Playoffy"). Under each score or time: the match's day ("wt 20.10"), its group or playoff stage, and "Bo3" for a match to come. Playoff rounds are plain Polish: Ćwierćfinał, Półfinał, Finał (Wielki finał after a lower bracket), Finał górnej/dolnej drabinki, Mecz o 3. miejsce; an open slot is "Zwycięzca półfinału", never "Zwycięzca SF2".
- **Live is the loudest.** A live row is a band in the theme's live colour with hairlines, "Na żywo · gra 2" above a larger score, and "Oglądaj" (the tournament's stream) under it.
- **Results balanced.** Winners in the theme's colour (`--mark`), losers greyed; a match to come in plain text, slightly quieter than before.
- **Phone.** The same poster, adapted: the facts above each pair, each team's crest over its name (two lines at most), the score or time between. A container query chooses it, so the first paint is right.
- **Before the draw** Terminarz shows the season's calendar: end of sign-ups, the draw, the stage with its rounds, matchdays or weeks (with match counts), the playoffs or LAN and the final, each with its dates and one fact; the step we are in is marked.
- **The match sheet** starts below the folder tabs at every zoom (it used to run through them at 3440 px), and follows the large-window zoom. Its head says the stage, the format and the live state; the page under it no longer repeats them. A game's line labels its kills and its time; stand-ins read "W zastępstwie: …"; winners take the theme's colour (the line-up's green edge is gone).
- **Casters.** For a caster, an upcoming match nobody casts offers "Castuj" in Terminarz and in its sheet, which opens the caster's corner on that match (`?match=`); a match the caster already casts links to the corner.

## Round 7, WP-83 (2026-12-21): Tabela

- **Standings tables.** Every table has the place, the crest and the whole name, then its numbers under their names (M, Bilans, +/−, Gry, Pkt for a group; Bilans, Gry and each series for the LAN qualifier), and a line under the last team that goes on (in the accent, with what it leads to) or over the first that drops (dashed). The line comes from the organizer's marks on the group; without them, from the bracket's size shared by the groups. Movement arrows and form bars are gone: they repeated the order in green and red. Rows grow with the window (50 to 92 px), so the tables fill a computer's screen.
- **Grupy instead of a tab per group.** Tabela's tabs are the overview and the playoffs (Grupy, Playoffy; Dywizje for a league). The overview draws every group side by side; a group's name opens its page (its table and the crossbox, "Kto z kim"), where the Grupy tab stays lit. ← and → still walk the groups.
- **The LAN qualifier's Tabela** is drawn stage by stage: Rozstawione (two go to the LAN) and Swiss (two go to the Finał kwalifikacji) while they play; then Rozstawione, Finał kwalifikacji and Mecze o miejsca; once every place is certain, the final order with the line under the LAN places. The format has no Buchholz; levels on series and games share a place.
- **The Swiss chart** is the prototype's own: one column per round, the seeded four and their final above, the Swiss field and the places matches below, matches grouped by record ("1–0"), an unpaired match as quiet dashes, where a team's qualifier ended beside its last match (LAN in the accent, its place greyed). It fits 1920×1080 without scrolling, grows with a larger window, and on a phone stands round by round.
- **Brackets** run left to right: plain names over the columns (Półfinały, Finał; 1/8 finału, Ćwierćfinały; a double bracket's Górna and Dolna drabinka with Runda n, Finał górnej, Finał dolnej, Wielki finał; Dzika karta first), no codes, a slot without its team as a dash, the line to where the winner goes lit in the accent once the winner is known. The tree zooms to fill the page (a LAN of four up to 2.6× at 1920); on a phone the rounds stand one under another.
- **Before the draw** Tabela shows the format: Zapisy (places taken of the limit), Losowanie (its date), each stage with what it is ("6 grup · z każdej awansują 3 najlepsze", "18 drużyn · podwójna drabinka"), and the tables empty with their lines.

## After round 7: the real build (S12d, 2026-12-21)

The owner chose this version as it stands, with "Mgła" and "Herb", Wiosenna's Terminarz by match days as on the live site (not the columns of five above), and Pick'em and Fantasy as their own places in the side navigation. The design for the real build is [NAVIGATION.md](../../NAVIGATION.md); where it and this file disagree, it wins. The prototype is not changed for it: it stays as the owner's reference.

## Phone, round 8 (WP-89, 2026-12-21): five navigations made for the thumb

The owner wants the phone to get its own navigation, made for fingers, and is not sure about floating elements (`NAVIGATION.md` section 7). The prototype now has five of them, chosen in the picker's row **"Telefon"** (`&phone=1` to `&phone=5`; "Obecny", or no `&phone`, keeps the frame's own bars as they were). Each is one file in `_designs/v10-klasyka-z-boku/phone/`. They share the places of the rail in its order, with Start always a place and Pick'em and Fantasy as places of their own after Statystyki when switched on (as `NAVIGATION.md` section 2 decides); every target is at least 44 px, so the folder tabs a version keeps grow from 35 to 44 px on a phone; sheets are dragged down to close, by a 44 px grip at their top or from their body when it is scrolled to its top (and close by the scrim, Escape for the one on top, or any move to another place); the current place's icon is filled in the accent colour as in the rail. Only one version floats. The computer's frame is unchanged.

- **1 Pasek.** The four places every visitor uses most (Terminarz, Tabela, Drużyny, Statystyki) in a bar under the thumb, and a fifth slot for the rest: with one place left it stands there itself, with more "Więcej" opens them in a sheet and takes the icon and word of the current one when the visitor is in one of them. The top bar keeps the logo (Start), the live state, search and the account. Nothing floats. Live: in the top bar, as the live match's crests and score (or "2 na żywo", the next match's day and time, the sign-up's days left), a tap away from the match. Folder tabs: kept above the page.
- **2 Arkusz.** One sheet is the whole navigation, and there is no top bar, so the page has the whole height. A bar at the bottom names where the visitor is (the place, and under it the current folder tab, "Runda 2") and holds the live state; a tap on it or a swipe up opens the sheet: the logo and the account at its top, every place as a large button in two columns, and search at the bottom, nearest the thumb. Nothing floats. Live: at the right end of the bottom bar. Folder tabs: kept.
- **3 Pokrętło.** The places are pages side by side. A dial of their words runs along the bottom edge, the current word in the middle with an accent line; turning the dial, tapping a word or swiping the page sideways moves to the next place, and the page follows the finger a little. On Drużyny the sideways swipe keeps changing the team, so there only the dial moves between places. Nothing floats. Live: on a match day a 44 px line just above the dial, "Na żywo · gra 2" and both teams with the score (several live matches open their list). Folder tabs: kept.
- **4 Zakładki.** The bar under the thumb turns into the current page's own selector. On Terminarz, Tabela and Statystyki the folder tabs move from the top of the page into the bar, turned over so they open towards the page above them (Statystyki's two rows both go down), and the places fold into one button that shows where the visitor is and opens every place in a sheet. On the other pages the bar holds the four main places beside that button ("Więcej"). Nothing floats. Live: in the top bar as in Pasek, and the live round's dot on its tab. Folder tabs: replaced by the bar.
- **5 Kafelki (pływa).** The one version that floats: a round button in the accent colour in the bottom right corner, under the thumb, over the page (the page ends with room for it, so its last row can scroll out from under it). It opens a home screen of places: the organizer's logo, every place as a large square tile (Terminarz's tile carries the live match's score or the next match's time), the account and search at the bottom; the button turns into the close, and a swipe down closes the screen too. The top bar keeps only the logo and the live state. Live: in the top bar and on Terminarz's tile. Folder tabs: kept.

For WP-09h: in the prototype the browser's Back goes to the previous place and a sheet closes only because the place changed. On a phone, and Android's Back above all, Back should first close an open sheet (a history entry for the sheet, or a Back handler) and only then leave the place. The versions' bars and gestures exist only in the phone layout (under 1024 px), so a touch screen of 1024 px or more keeps the computer's frame alone.
