# Navigation of a tournament's public site: concept board

WP-69, step S12b, 3 December 2026 (Opus). Twenty ideas, then the eight that were built, then the numbers. Run `npm run dev:local`, open `http://localhost:3100/prototype/navigation`.

**The problem.** Everything for players and fans is one scrolling page of full-screen snap sections, with a top bar and dots on the right. The screens are liked; moving between them is clunky. Loading is no longer the reason to keep it on one page.

**How two ideas are compared.** Each idea gives five answers: F, what is the first screen; V, what is always visible; M, how do I move; D, what does depth look like (team, player, match, stats page); P, what is the phone's own version. Two ideas that share three or more answers are the same idea, and one goes. Anything that is a top bar with other styling goes too.

**An action** is one click, tap, key or swipe. Typing a word counts as one.

---

## 1. The twenty ideas

### 1. Wydanie (an edition) — built, classic

The first screen is today's front page, set by what is going on: the next match as the lead, last night's results, the record that fell, who jumped in the table. On match day the live match takes the lead; before the season, registration does; after it, the champion. There is no menu to read first, because the content is the menu: every story is a door, grows into its page and shrinks back into its place, and every page ends with three more doors. The full contents are one sheet away.

```
 (mark)                                     (you)
 ┃ BOCIARNIA JUNIOR            wczoraj
 ┃      20:30                  STATEK 0:2 JASIE
 ┃      VOODOO MONKEY          rekord: 30, Midir
 ┃ ─────────────────────────── tabela: Voodoo +2
 ┃ hero, opis, Discord ...     ...
                 (Spis)
```

F: a front page that is different every day. V: the tournament's mark and "Spis". M: through the stories; contents sheet for the rest. D: a story grows out of its slot into a full page and ends with related stories. P: one column of stories; "Spis" is a thumb button that opens a sheet; a swipe goes to the neighbouring story.

### 2. Tytuł (the title is the menu) — built, classic

Today's big centred title, taken seriously: it is the only navigation. On Start the titles of all screens stand as large words, each with its living number (today 20:30, Voodoo Monkey 3:0, 30 kills), over the hero. Choosing one moves that word to the top as the page's title and folds the others into it. Clicking the title unfolds them again. One level deeper the title gets a second word (Drużyny / PSY) and each word opens its own neighbours; arrows beside the title step to the next one. Start typing anywhere and the title becomes what you type.

```
  TERMINARZ      dziś 20:30          DRUŻYNY / PSY ⌄
  TABELA         Voodoo Monkey 3:0   ‹               ›
  DRUŻYNY        12             →    [ the team ]
  STATYSTYKI     30 zabójstw
```

F: the hero with the list of large words. V: the title of where you are, nothing else. M: the title unfolds in place; or type. D: one more word in the title; content slides in from the right, siblings left and right. P: the title sits at the bottom edge under the thumb, unfolds upwards, and is swiped to the sibling.

### 3. Kolumny (columns) — built, classic

Nothing is ever replaced, everything opens beside what you came from: sections, then the list, then the team, then the player, left to right. Older columns narrow to spines with a vertical name and are one click away. A wide screen shows table, team and player at once; a laptop shows two. Opening something with Shift held keeps what is there, so two teams stand side by side. The whole row of columns is the address.

```
 sekcje │ tabela        │ VOODOO MONKEY   │ BUDDA
 Tabela▸│ 1 Voodoo    ▸ │ skład           │ 13,69
 Termin.│ 2 Team Pol    │  Budda       ▸  │ ...
 Druż.  │ 3 ...         │  mecze          │
```

F: the column of sections with a live line each, and the column "Dziś". V: the trail of columns you came through. M: choose in any column; everything to its right follows. D: one more column; nothing closes. P: one column at a time; the trail is a stack of spines at the bottom, a swipe to the right goes back.

### 4. HUD — built, creative

The game's own interface. At the bottom: the portrait of the selected unit (the tournament, a team, a player, a match), its abilities on Q W E R D F, and six inventory slots that hold the last places you visited. Select a team and the abilities become that team's. The ultimate is whatever matters now: registration, the next match (its cooldown sweeps down to the start), the live match (ready, glowing). Holding Tab shows the table, like the game's scoreboard. Statistics are the shop: a grid of 23 items with categories and a search.

```
              [A] 20:31 [B]
                 (screen)
 ┌──┐ Q   W   E  ╔R╗  D  F      ▫▫▫   shop
 │P │ ter tab dru ║21║ sta ...   ▫▫▫
```

F: the hero media as the battlefield with the HUD over it. V: portrait, abilities, inventory. M: select a unit, press its ability. D: selecting a unit; its abilities replace the tournament's; the shop opens as a side panel. P: four abilities in a thumb arc around the portrait; the portrait pulled up shows the rest.

### 5. Minimapa — built, creative

The site is a place. The first screen is the map in the tournament's colours: our base is Start and your account, the enemy base is the bracket and the final, the middle lane is the season with a tower for every round (fallen ones are played), the top lane holds tables, the bottom lane the teams as creeps in order of rank, the river today's matches as runes, the jungle camps statistics, Roshan's pit the records, the secret shop the card game, the outposts Pick'em and Fantasy. Later the same map sits in the corner as a minimap with the camera's rectangle, and a click on it moves the camera in that direction. A live match is a ping.

```
   [tabele]━━━━━┳━━[DRABINKA]
   ┃  camps  ╱river╱     ┃
   ┃ [R4]━●live●━[R5]    ┃
   ┃  ╱river╱   camps    ┃
 [START]━━━━━┻━━[drużyny]
```

F: the whole map. V: the minimap with the camera. M: click on a place; arrows walk to the neighbour; hold M for the big map. D: the camera zooms into the place (lane, team, player). P: a round minimap under the thumb; tapped, it is the lower two thirds of the screen.

### 6. Transmisja (broadcast) — built, creative

The tournament is always on air. Start is a director that cuts between scenes: the next match, last results, the table, a record, a team, a player. Touch anything and you are the director. Every screen of the site is a scene with a lower third that names it; the ticker at the bottom carries the headlines and each is a link; the running order shows what comes before and after. Going deeper is a close-up: the strap you clicked opens over the frame with the tournament's own wipe.

```
                                  ((logo)) ● NA ŻYWO
            (scene)
 ▌TERMINARZ  runda 4            ‹ 3/9 ›
 ━━ Midir 30 zabójstw ━ Statek 0:2 Jasie ━ ...
```

F: the programme, which plays by itself. V: the lower third and the ticker. M: next or previous scene, a headline, the running order. D: a close-up over the scene, with its own short running order. P: full-height scenes, swipe up for the next one, the strap pulled up is the running order.

### 7. Powtórka (the season as a replay) — built, creative

The season has a replay bar like a Dota replay: days as ticks, matches as markers, phases as chapters, play, speed, jump to the next match or the next fallen record, and "na żywo" to come back. The whole site shows that moment: the table as it stood, the records of that day, the matches still ahead. What you look at is the camera: tournament, table, matches, teams, statistics, or one team or player whose matches alone then light up on the bar. A match opens the bar into its games.

```
   TABELA     2 grudnia, runda 4
   1 Voodoo Monkey  ▲2
   ...
 ▶ 4x ┣━▫▫━▪▪▪━┃R3┃━▪▪●━━━━▫▫▫━ LAN ┫ NA ŻYWO
 kamera: [tabela] mecze drużyny statystyki
```

F: the current moment: today and what stands where. V: the replay bar and the camera. M: in time with the bar, in subject with the camera. D: the camera follows a team or a player; a match expands the bar into its games. P: time runs down the right edge under the thumb; the camera is at the bottom.

### 8. Draft (hero pick with teams) — built, creative

The pick screen. All crests are the grid, two sides are empty. Nobody picked: the league. One crest picked: that team. Two picked: their match, their history, their draft preparation. Below the sides, players are picked the same way, so two players compare. The lenses in the middle (mecze, tabela, skład, statystyki) always apply to what is picked. A captain finds their team picked already and the next rival hovering.

```
 ┌ PSY ┐   [mecze][skład][styl][draft]  ┌ ? ┐
 │crest│    ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦        │   │
 └─────┘    ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦ ▦        └───┘
```

F: the pick grid with two empty sides. V: the two picks. M: choose who, then what. D: a second pick, then players; undo a pick to go up. P: both slots at the bottom by the thumb, the grid above them.

### 9. Koło (the chat wheel) — reserve

The wheel around the crest on Start; afterwards a knob. Hold it (or a key, or the right button), flick towards one of eight directions, done: the fastest menu known, no reading needed after a day. A second ring holds the section's own children.

```
        Terminarz
   Tabela   ◉   Drużyny
        Statystyki
```

F: the wheel around the tournament's crest. V: a knob. M: hold and flick. D: a second ring. P: the wheel as a quarter circle in the thumb's corner.
**Not built:** it launches things, as HUD does, and people who never discover holding are left with a slow menu. Its phone form lives on as HUD's thumb arc. First reserve.

### 10. Kompendium (the book) — reserve

The TI compendium: cover, two-page spreads (table left, schedule right), bookmarks on the edge, ribbons for your team and your Pick'em. Pages turn.

```
 │ TABELA      ┃ TERMINARZ   │▐ drużyny
 │ ...         ┃ ...         │▐ statystyki
```

F: the cover with the season's opening spread. V: the bookmarks on the edges. M: turn pages, or a bookmark. D: a fold-out page. P: single pages, swiped.
**Not built:** lovely, but it imposes an order on things that have none, and the page turn costs time on every move. Second reserve.

### 11. Ręka (a hand of cards)

Where you can go is the hand you hold; the hand is dealt by context (a team deals its players, its next match, its style). Playing a card puts it on the table.

```
        (screen)
    ╱▔╲╱▔╲╱▔╲╱▔╲
```

F: a full hand on an empty board. V: the hand. M: play a card. D: the next hand. P: a fan under the thumb.
**Not built:** shares V, M and P's shape with HUD (a bottom row that changes with the selection) and says less; it would also compete with the real card game.

### 12. Jedno płótno (one canvas)

The whole league is one large board; zooming in goes from league to group, team, player, game.

```
 [A ▫▫▫▫]   [bracket ─┬─ ]
 [B ▫▫▫▫]   [stats ::::]
```

F: the whole board. V: the zoom ruler. M: pan and zoom. D: zoom. P: pinch.
**Not built:** F, M and D are Minimapa's, without the map that tells you where you are; zooming is slower than choosing.

### 13. Szyna z podglądem (a rail with peeks)

A narrow rail; hovering a section opens a panel with its live content, so that most targets are one click from everywhere; details open in a drawer.

```
 ▌⌂ │ Terminarz ┌ dziś: 3 mecze ┐
 ▌≡ │           └───────────────┘
```

F: the hero beside the rail. V: the rail. M: peek and click. D: a drawer. P: a tab bar with sheets.
**Not built:** Kolumny's first column is this rail with the peek already open, and goes on where the rail stops.

### 14. Paleta (type to go)

One field, in the middle of Start and then at the bottom. Type a player, hero, team or round; the answer itself appears, not a link to it.

F: the hero with a field. V: the field. M: type. D: the answer opens in place. P: the field above the keyboard.
**Not built alone:** a visitor who does not know what to type is lost. It lives in Tytuł, where the title is the field, and as `/` in every design that has room for it.

### 15. Trzy czasy (yesterday, now, next)

Three planes side by side: Było (results, records, history), Jest (live, table, teams), Będzie (schedule, preparation, Pick'em, registration).

```
 było ‹ │      JEST      │ › będzie
```

F: Jest. V: the two edges. M: left and right in time. D: up and down. P: three swipes.
**Not built:** time as the axis is Powtórka, which can stop at any moment instead of three.

### 16. Linie (every team is a line)

The season as one chart: a line per team, rising and falling through the rounds and running on into the bracket. A crossing is a match, a line is a team.

```
 ─╮╭──╮ ╭── U1 ──
 ─╯╰─╮╰─╯
```

F: the chart. V: the chart, thin, at the top. M: follow a line or pick a crossing. D: the line thickens to a band with the team. P: the chart turned, time downwards.
**Not built:** it has no place for rules, the account or the card game, and 24 lines do not read on a phone. The table movement shown while Powtórka plays is its best part.

### 17. Menu klienta (the client's main menu)

The Dota client: hero in the middle, PLAY in the corner, sections along the top.

F: the hero scene. V: the top row. M: the top row. D: pages with tabs. P: a drawer.
**Thrown away:** a top bar with other styling.

### 18. Konsola (the developer console)

The backquote key opens a console; `team psy`, `record kills`.

F: the hero. V: nothing. M: type. D: the output. P: none worth having.
**Thrown away:** M, D and F are Paleta's, and it excludes nearly everyone.

### 19. Biurko (an analyst's desk)

Free tiles, up to four at a time; arrangements can be saved and shared.

F: yesterday's arrangement. V: the tiles. M: drag a section into a tile. D: a tile maximised. P: one tile.
**Not built:** V, D and the use of width are Kolumny's, with more work for the visitor. Fits casters, not fans.

### 20. Drzewko talentów (talent tree)

Levels 10, 15, 20, 25 with a left and a right choice each; the way to every page is at most four choices.

F: the trunk. V: the tree icon. M: left or right. D: higher. P: two thumbs.
**Thrown away:** up to four actions for any target is slower than today.

---

## 2. The eight, and why they are not alike

| | Idea | What carries the navigation |
|---|---|---|
| 1 | Wydanie | the content itself |
| 2 | Tytuł | one word, and typing |
| 3 | Kolumny | a trail that never closes |
| 4 | HUD | a selected unit and its abilities |
| 5 | Minimapa | a place on a map |
| 6 | Transmisja | a running order that plays |
| 7 | Powtórka | a moment in time |
| 8 | Draft | who, then what |

No pair shares more than one of the five answers.

## 3. Build notes for each

Common to all: every place of the owner's list is reachable; `Escape` goes up one level; `/` searches where the design has a search; `?` lists the keys; the first visible change comes in the same frame as the input; only `transform` and `opacity` move; with reduced motion the same things happen at once, without movement. Rules, prizes and privacy belong to the tournament's own identity, so each design places them where its tournament's mark lives, plus where they are needed (rules beside registration and the match, prizes beside the bracket).

### 1. Wydanie

- **Page.** A 12-column sheet on the tournament's own background, no boxes: hairlines, one very large lead, type sizes that rank the stories. The hero (video or image), description, buttons, socials and sponsor are a permanent part of the sheet: the lead in registration and when there is nothing newer, a wide band below the fold otherwise. The date line under the mark says which day it is. The foot of the sheet (the imprint) holds Regulamin, Nagrody, Prywatność, editions, socials.
- **Lead by state.** registration: the hero, deadline countdown, register, the crests that are in. season: the next match, two huge crests and the countdown. matchday: the live match with its score and stream; tonight's other matches run as a column. playoffs: the bracket's current round, drawn. finished: the champion, their road, the MVP.
- **You.** A player or captain gets a column of their own on the sheet (their next match, form, what needs doing: lineup, availability). The organizer's and caster's doors are there too.
- **Spis.** A full sheet (key `S`, the mark, the thumb button): every section with one line of today's content; the 23 stats pages and the teams' crests are listed there directly, so anything is two actions away from anywhere. Typing filters it.
- **Inside a page.** The running head (section, name) and, at the end, three related stories chosen by meaning (a match leads to both teams and the next match of the day). The live match, on match day, is a thin line stuck to the bottom of every page.
- **Motion.** A story grows from its slot to the page (it becomes it); back shrinks it into the slot (you know where you came from). The contents sheet comes from below, because it lies under everything.
- **Phone.** One column; the lead is the first screen; the thumb button bottom centre; a horizontal swipe on a story page goes to the neighbouring story.

### 2. Tytuł

- **Start.** The hero full-bleed, the tournament's logo, the list of words in the theme's header font, as large as fits, each with its living number at a fixed column. Hovering or focusing a word shows that screen, faint, behind the list. Register / live match / next match / champion is the first word, by state, in the accent colour. Description, Discord, trailer, socials and the sponsor sit in a quiet row under the list, with Regulamin, Nagrody, Prywatność as small words.
- **The title.** Centred as today. A chevron only where it unfolds. Path words: `Drużyny / PSY / phaate`, the last one large, the earlier ones small. Arrows left and right step through siblings (teams by rank, players of the team, matches of the day, stats pages of the group). When the content is scrolled the title shrinks to a line.
- **The unfolded title** is the same list of words, over the dimmed page, with the current one in its place; a word with children shows them beside it (the 23 stats pages, the teams' crests, the groups, the account's tabs) on hover, focus or right arrow. So any child is two actions away.
- **Typing** a letter anywhere replaces the title by the typed text, with results below in the same large type; Enter takes the first.
- **You.** The account's word is your own name (or Zaloguj). The bell is a small number on it. Admin and caster are its children.
- **Live.** On match day the score stands beside the title everywhere, as a word.
- **Motion.** The chosen word travels from the list to the title (it is the same word); others fold into it. Deeper comes from the right, up from the left; siblings slide the way of the arrow.
- **Phone.** The title at the bottom, 56 px, unfolding upwards with the nearest words at the thumb; swipe the title for siblings; pull it up to search.

### 3. Kolumny

- **Columns.** Full height, hairline between, no boxes. The first is 220 px: the mark, sections each with a live line, at its foot you (name, bell, admin, caster) and the small words (Regulamin, Nagrody, Prywatność, editions). Widths by content (list 320 to 420, team 560 to 720, bracket and stats pages take the rest). The newest column gets the room it needs; older ones go narrower in order, then become 44 px spines with a vertical name and the crest.
- **Dziś**, the opening column, is Start: hero media, description, register, live or next match, last results, the record, Discord and sponsors.
- **Address.** The path is the deepest place; the columns to its left are its parents, plus `trail=` when the visitor came another way or compares with Shift.
- **Keys.** Left and right move between columns, up and down between rows, Enter opens, Escape closes the last, `1..9` sections, `/` filters the focused column.
- **Live.** On match day the first column's top line is the match, with the score.
- **Motion.** A new column slides out from under the one it came from; a spine folds and unfolds in place.
- **Phone.** One column. At the bottom a stack of the trail's names (the thumb goes back to any of them in one tap); swipe right closes the last; the first column is a full thumb-sized list.

### 4. HUD

- **Field.** The screen fills everything above the HUD. The HUD is about 112 px, in the theme's colours and shapes; it is not a bar across the page but three objects standing on the bottom edge: portrait, abilities, inventory. At the top centre a small scoreboard: crest, score or time, crest, of the live or next match, only while one is near.
- **Abilities of the tournament.** Q Terminarz, W Tabela (Grupy, Swiss, Dywizje by format), E Drużyny, R the ultimate, D Drabinka / LAN when there is one, F Gra karciana. Ultimate by state: Zapisy, the next match with the cooldown, the live match, the final, the champion. Pick'em and Fantasy are extra abilities when on. The talent-tree button above them: Regulamin, Nagrody, Prywatność, Discord and socials, editions. Hovering an ability shows its tooltip with the living content (tonight's matches, the top four), which can be clicked.
- **Other units.** Team: Q Mecze, W Skład, E Styl gry, R Przygotowanie against the next rival; their five players stand above the portrait as the team's units. Player: Q Gry, W Bohaterowie, E Dossier, R Rekordy. Match: Q Gra 1, W Gra 2, E Gra 3, R the stream or preparation. The tournament's crest beside the portrait deselects.
- **Shop.** Statistics: a side panel with the 23 as a grid of icons in their groups and a search; key `B`, and a gold button by the inventory whose number is the count of records that fell this round.
- **Inventory.** Six places: the last ones visited, pinned by dragging or right click; keys `Z X C V B N` except B, so `Z X C` `1 2 3`. F1 selects your own unit (your team), Tab held shows the table, Alt held shows every key.
- **You.** The portrait's own frame on the far left edge holds your avatar with the bell; the caster's and organizer's doors hang there.
- **Motion.** Choosing a unit changes portrait and abilities with a short flip (you control something else now); an ability press presses in and the screen answers from below; the cooldown sweeps because it is a clock.
- **Phone.** Four abilities around the portrait in the thumb's corner (mirrored for left hands is not needed: bottom right), the rest by pulling the portrait up as a sheet; the scoreboard stays at the top.

### 5. Minimapa

- **Map.** Drawn as SVG in the theme's colours (dark or light), recognisably Dota: diagonal river, three lanes, two bases, towers, camps, pit, outposts, shops. Readable labels with one living line each. Not decoration: every drawn thing is a link. Positions as in the idea above; the lane of towers has exactly the season's rounds or phases; creeps on the bottom lane are the teams' crests in order; runes in the river are today's matches.
- **Minimap.** Bottom left, as in the game, 200 to 260 px; the camera rectangle on the current place; the trail of the last three places as faint dots; a live match pings. Hover names the place and shows its line; a click goes there. Key `M` (or Space) toggles the big map.
- **Screens** fill the window; a screen never hides under the minimap (it reserves the corner or slides the map away while reading at narrow widths).
- **Neighbours.** Arrow keys walk to the neighbouring place in that direction; the edges of the screen carry the neighbour's name.
- **You.** The fountain in our base: your account and your team; the bell is a ping there; admin is the courier, the caster's corner the observer ward. Regulamin, Nagrody (the enemy throne room, next to the final) and Prywatność (our base's shrine).
- **Motion.** The camera moves the way the map says: going from tables to teams slides the screen diagonally; entering a team zooms in, up zooms out.
- **Phone.** The map screen is built for portrait (the map rotated is not needed: it is a square with the list of today's matches under it). Afterwards a round minimap bottom left; tapped, a square map from the bottom with 48 px targets.

### 6. Transmisja

- **Frame.** Full-bleed scene; the tournament's bug top right with the on-air light only when something is live; lower third bottom left (scene's name and one line); ticker along the bottom edge; the running order button at the right of the lower third.
- **Programme.** By state: registration (hero, deadline, who is in, prizes, rules), season (hero, next match as a versus scene, last results, table, mover, record, team spotlight, player spotlight), matchday (the live match first and between all others), playoffs (bracket, path of both finalists), finished (champion, MVP, records, thanks). Eight seconds each, a thin progress line in the lower third; any input stops it, a "wróć do programu" light brings it back. Hidden tab and reduced motion never play.
- **Running order.** A vertical strip from the right (key `O`): all screens of the site as programme items grouped in blocks (Rozgrywki, Drużyny, Statystyki, Studio: rules, prizes, account, card game), the current one marked; the team crests and stats pages are items inside blocks. `1..9` cut to the first nine, left and right to the neighbours.
- **Depth.** A close-up: the clicked strap grows over the frame; its lower third is the team's (crest, record) with the close-up's own order: skład, mecze, styl, or a player's. Escape cuts back to the scene.
- **You.** "Studio" strap at the bottom right of the ticker: your name, the bell, my team; casters and organizers get their doors as "reżyserka".
- **Motion.** Between scenes a cut with a 200 ms wipe in the tournament's colours, under which the new scene is already drawn. The ticker moves slowly and stops under the pointer and focus.
- **Phone.** Full-height scenes, swipe up and down for the next; the lower third sits above the thumb and pulls up into the running order; the ticker is one line that is swiped.

### 7. Powtórka

- **Bar.** The bottom 96 px: chapters (Runda 1, Grupy, Drabinka), days, matches as markers coloured by the winner, fallen records as small diamonds; the playhead with the date; play, speed 1x 4x 16x, previous and next event; "na żywo" lit when at the present. In registration the bar has not begun: it shows the weeks to come with the deadline. Dragging is live: the screen follows (16 ms for tables).
- **Camera.** At the left above the bar: Turniej (Start), Tabela, Mecze, Drużyny, Statystyki, Drabinka, Karty; Pick'em, Fantasy when on; "więcej" for Regulamin, Nagrody, Prywatność, editions. The camera on a team or player narrows the bar's markers to theirs and shows the camera's name, crest and a button to let go.
- **Start** is the moment: the day's matches and results large, the hero behind; what changed since the previous day (places, records).
- **Address.** `at=` holds the moment when it is not now; every place works at every moment.
- **Match.** The bar's markers open into the games with their length and the kills per game; the rest of the season dims.
- **You.** At the right end of the bar: your name, bell; "twoje mecze" lights yours on the bar.
- **Motion.** Table rows move to their new places as time passes; numbers count; nothing else.
- **Phone.** The bar is a vertical strip 44 px wide at the right edge, newest at the bottom; a thumb drag shows a large date beside the thumb; the camera is a row at the bottom.

### 8. Draft

- **Pick screen.** The crests in the grid grouped by division or group (as heroes by attribute), each with rank; left and right the two sides; the middle top shows the next or live match as the suggested pair (one click picks both). The hero and the register button are the screen's background and its empty state. Under the grid: the league's lenses.
- **Sides.** Always at the left and right edges (64 px when a lens is open, 220 px on the pick screen): crest, name, record, undo. Clicking an empty side opens the grid over the lens.
- **Lenses** with nobody picked: Mecze, Tabela, Drabinka, Statystyki, Gra karciana, (Pick'em, Fantasy). One: Mecze, Skład, Styl, Statystyki. Two: Ich mecz, Historia, Przygotowanie, Porównanie. With a player picked on a side the lens shows the player; with players on both sides, the comparison.
- **The league's own things** (Regulamin, Nagrody, Prywatność, editions, socials, account) open from the mark in the middle of the bottom edge.
- **You.** Your own crest is already picked on the left when you sign in as a player or captain, your next rival pulses; "Moja drużyna" is a lens of your own team (Mecze, Skład, Dostępność).
- **Address.** The pair and lens map to the normal addresses (team, player, match, prep), plus `vs=`.
- **Motion.** A picked crest flies to its side (it is taken from the grid); undo flies back; a lens changes without moving the sides.
- **Phone.** Both slots and the lens between them at the bottom; the grid above, four to a row; a swipe changes the lens.

---

## 4. Actions to a target

Counted from Start, signed in as a captain in the season state. "Today" is the live site on 3 December 2026.

| Target | Today | Wydanie | Tytuł | Kolumny | HUD | Minimapa | Transmisja | Powtórka | Draft |
|---|---|---|---|---|---|---|---|---|---|
| The next match | 2 | 1 (0 to see it: it is the lead) | 1 (the lead word) | 1 | 1 (R) | 1 (its rune) | 1 (the bug) | 1 | 1 (the suggested pair) |
| My team | 1 | 1 | 1 | 1 | 1 (F1) | 1 (the fountain) | 1 (the studio strap) | 1 | 0 to 1 (already picked) |
| A player's page | 3 | 2 | 2 (on touch 3) | 3 | 2 | 2 | 3 | 3 | 2 |
| The record for kills | 2 | 1 | 1 (on touch 2) | 1 | 2 (shop, Rekordy) | 1 (Roshan's pit) | 2 | 1 | 2 |
| The rules | 1 (a scroll first on a phone) | 1 after a scroll | 1 | 1 | 2 (talents, Regulamin) | 1 (the base shop) | 2 | 1 | 2 (the mark, Regulamin) |
| **Total** | **9** | **6** | **6** | **7** | **8** | **6** | **9** | **7** | **7 to 8** |

Counted by the Opus review on a desktop, signed in as a captain in the season state; hovering is not counted. Minimapa and Powtórka needed 2 for the next match in the review; their fixes made it 1. Transmisja is as quick as today's site in actions, not quicker; the others save one to three.

The review also found: on match day the live match is one action from every page in all eight (Powtórka and Minimapa on a phone only after the fixes), and before the season registration is (Wydanie and Powtórka after the fixes). Moves on the development server took 41 to 163 ms to the first visible change at normal speed and 183 to 698 ms with the processor slowed four times; after the fixes, Wydanie's later moves are about 64 ms and HUD's 48 to 96 ms. A production build is faster; it was not measured frame by frame.

## 5. What was found while building

- **Where they differ from the build notes.** HUD shows the table while T is held (Tab is kept for the keyboard), its inventory keys are 1 to 6, and the keys are always shown, so Alt is not needed. Tytuł's title does not shrink while the content scrolls. Kolumny's columns cannot be resized by dragging. Draft's sides change width at once, not animated.
- **The shared part.** One data bundle per tournament is in the first HTML (the stats dataset included: 52 to 148 kB compressed), so no move waits for the network: moves measured 7 to 40 ms. The season can be shown at any moment (Powtórka uses it; a new moment costs 0.4 to 2.3 ms). Where the real data has no end (PDL S2's LAN, PDL S1's bracket), a separate fixture plays it out from the real teams; those matches are marked as made up.
- **Not live components.** Most screens are rebuilt in the look of their pictures, because the live components read Firestore or the window's width: tables, bracket, Terminarz, the match, the crest wall and team, the player, preparation, Pick'em, Fantasy, rules, prizes, account. Live: the stats hub and its pages, the Swiss chart, the hero video, the card game.
- **Phones.** 18 live stats pages were never laid out for a phone; in a narrow pane they keep the desktop layout, shrunk to at least 70% and panned sideways.
- **Left open after the review.** Draft's sides change width at once; a Terminarz round of three or four matches leaves part of Transmisja's frame empty; HUD's shop can cut its last row; at four times slower processor HUD's and Wydanie's moves still take 200 to 550 ms; the live card game logs a warning about animating a colour (its own code, `ActionBar.tsx`, outside the prototype). The round "N" in a corner is Next's development badge, not part of any design.
