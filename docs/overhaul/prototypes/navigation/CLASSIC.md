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
