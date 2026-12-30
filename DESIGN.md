---
name: Tournament platform
description: Every page is a match poster, set in the organizer's own colours and type.
colors:
  nocturne-night: "#0d0d12"
  nocturne-night-raised: "#16161d"
  nocturne-text: "#ffffff"
  nocturne-muted: "#a1a1af"
  nocturne-crimson: "#8b1538"
  nocturne-gold: "#d4af37"
  nocturne-mark: "#b06078"
  wiosenna-paper: "#eeebe8"
  wiosenna-surface: "#e9e0df"
  wiosenna-text: "#1a1a1a"
  wiosenna-title: "#0a0a0a"
  wiosenna-crimson: "#8b1538"
  live-red: "#e5534b"
  discord-blurple: "#5865f2"
  prize-gold: "#e3b23c"
  prize-silver: "#b9c2cc"
  prize-bronze: "#cd8145"
  prize-gold-light-theme: "#a8740f"
  prize-silver-light-theme: "#5b6672"
  prize-bronze-light-theme: "#94491a"
typography:
  poster-name:
    fontFamily: "Oxanium ExtraBold, sans-serif"
    fontSize: "42px"
    lineHeight: 1.02
  page-title:
    fontFamily: "Oxanium ExtraBold, sans-serif"
    fontSize: "58px"
    lineHeight: 1.02
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: "Oxanium ExtraBold, sans-serif"
    fontSize: "20px"
    lineHeight: 1.2
    letterSpacing: "0.04em"
  rail-word:
    fontFamily: "Oxanium ExtraBold, sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "0.01em"
  reading:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "17.5px"
    lineHeight: 1.62
  body:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "14px"
    lineHeight: 1.35
  number:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "15px"
    fontFeature: "tnum"
  tab-label:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "12.5px"
    fontWeight: 700
    letterSpacing: "0.1em"
  section-label:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "12px"
    lineHeight: "18px"
    letterSpacing: "0.2em"
rounded:
  hairline: "3px"
  panel: "8px"
  tab: "10px"
  rail-slot: "12px"
  phone-sheet: "16px"
  full: "999px"
spacing:
  gutter-phone: "16px"
  gutter-desktop: "48px"
  rail: "72px"
  tab-band: "58px"
  phone-bar: "60px"
  game-gap: "28px"
  column-gap: "48px"
components:
  folder-tab:
    textColor: "{colors.nocturne-muted}"
    typography: "{typography.tab-label}"
    rounded: "{rounded.tab}"
    padding: "0 16px"
    height: "38px"
  folder-tab-current:
    textColor: "{colors.nocturne-text}"
    height: "44px"
  rail-item:
    size: "48px"
    rounded: "{rounded.rail-slot}"
  rail-item-current:
    textColor: "{colors.nocturne-crimson}"
  standings-row:
    typography: "{typography.number}"
    height: "50px"
  captain-button:
    backgroundColor: "{colors.discord-blurple}"
    textColor: "{colors.nocturne-text}"
    padding: "0 14px 0 16px"
    height: "36px"
  sign-in-button:
    backgroundColor: "{colors.discord-blurple}"
    textColor: "{colors.nocturne-text}"
    rounded: "{rounded.full}"
    height: "44px"
  search-panel:
    backgroundColor: "{colors.nocturne-night}"
    rounded: "{rounded.panel}"
    width: "660px"
---

# Design System: Tournament platform

This file records the look of the new platform's public pages as they stand on 2026-12-30: Terminarz, the match window, Tabela, Drabinka, Drużyny, Regulamin, Nagrody and Prywatność, and the frame around them. It is for anyone, person or agent, who designs or builds a screen here.

**The values above are examples, not constants.** They come from two real themes, PDL S2 ("Nocturne", dark) and Wiosenna (light). Every tournament brings its own colours and fonts, so code uses the theme's variables and never these values. The exceptions are the colours without a theme's name (live red, Discord, prize metals), which are the platform's own.

Pages not yet rebuilt still show the old site's look. So do the utilities in `src/app/globals.css` (`glass-panel-premium`, `pdl-card`, `text-shine-gold` and similar) and `src/styles/*-theme.css`. They are not part of this system. The source is `src/features/*/components/*.css` and `src/ui/`; owner decisions are in `docs/overhaul/NAVIGATION.md`.

## Overview

**Creative North Star: "The Match Poster"**

Each page is one composed poster, sized to the window it hangs in. Team names, scores and crests are set large and stand directly on the page. Nothing frames them: a hairline, a gap or a faint band of colour does the work that a box would do elsewhere. What matters most is simply the biggest thing on the page.

The poster belongs to the organizer. They choose the paper, the ink and the typeface; the platform keeps the composition. The same layout has to look finished in crimson on near-black, in dark ink over a painted landscape, and in a theme nobody has seen yet.

Around the poster the frame stays quiet and still. The navigation has no background, the tabs never move by a pixel, and one page dissolves into the next through a short mist. The site should feel like a crafted game client, not a generic web page. The organizer's panel and the wizard, which are not built yet, follow this same system: the tournament's theme, the same tables, team rows and match rows.

**Key Characteristics:**
- Large type on open ground, with no cards around content.
- One accent, used for the current place, the winner and the next step.
- Cut corners and slanted stripes as the recurring shapes.
- Rows and names sized by the window, so a page fills the screen without a script measuring it.
- Layout, spacing and type scale fixed; colours and fonts the organizer's.

## Colors

One accent and one ink on the organizer's own ground; every line, wash and grey is mixed from those.

### Primary
- **Nocturne Crimson** (`--site-accent`, from `--tournament-primary`): the line over the teams that go through. The current tab's top edge, the current place in the navigation and focus rings use its lightened form, `--site-accent-ink` (at least 62% lightness; on a light theme at most 55%), which is 4.9 to 1 on Nocturne Night. As a wash of 13 to 16% it marks the next match and a group result that was won.

### Secondary
- **Nocturne Gold** (`--tournament-secondary`): only the second of the two drifting lights behind the page. It carries no meaning in the interface.
- **Nocturne Mark** (`--tournament-mark`): the winner's name and score, and today's date. It is the theme's heading colour, or 68% accent mixed with 32% text when the theme sets none. Wiosenna's mark is its crimson.

### Tertiary
- **Live Red** (`--site-live`): a match being played, and nothing else. It is the same in every theme.
- **Prize Gold, Silver and Bronze**: places in Nagrody only, with darker versions for light themes.
- **Discord Blurple**: buttons that lead to Discord.
- **Team colour** (`--team`): read from each team's logo. It colours that team's stripe, header and section labels on its own page, and nothing outside it.

### Neutral
- **Nocturne Night** and **Wiosenna Paper**: the page's ground, usually under the organizer's picture with an overlay and two very faint drifting lights in the theme's colours.
- **Text** and **Muted** (`--site-text`, `--site-muted`): names and numbers; then dates, records and column heads.
- **Hairline** (text at 14%), **Strong line** (text at 28%), **Wash** (text at 6%): dividers, outlines and hover, always mixed from the text colour so they work on any ground.
- **Loser's Grey** (text at 50%): the side that lost.

### Named Rules
**The Borrowed Ink Rule.** No page names a colour of its own. If a colour is not a theme variable, a mix of one, a team's own colour or one of the platform's fixed colours above, it does not belong.

**The Winner Is Marked Rule.** The winner takes the mark colour and the loser turns grey. Never green for a win or red for a loss: the accent may be either.

**Known gaps.** The product's standard is WCAG 2.1 AA, and these uses miss it today. They are defects to fix, not patterns to copy:
- Nocturne Crimson on Nocturne Night is 2.1 to 1. That is too low for the match window's section labels (4.5 needed).
- Nocturne Mark is 4.4 to 1, just short for text below 24px (or below 18.7px bold).
- On Wiosenna, Loser's Grey is 3.1 to 1 and Live Red 2.9 to 1, too low for small text.

## Typography

**Display Font:** the theme's heading font (`--tournament-header-font`; Oxanium ExtraBold in PDL S2, Logik Extended Bold in Wiosenna)
**Body Font:** the theme's text font (`--tournament-body-font`; Oxanium, Logik 6)
**Label/Mono Font:** none; labels use the text font, spaced out and in capitals

**Character:** a poster's contrast in size: very large names and scores against small, calm facts, with little in between. The typeface is never the page's choice, so hierarchy has to come from size, case and colour.

### Hierarchy
- **Poster name** (heading font, about 17 to 42px, line-height 1.02, capitals): team names in Terminarz, at half the height of the row's crest (34 to 84px). The score between them is slightly larger.
- **Page title** (heading font, 30px on a phone to 58px, line-height 1.02, tracking -0.025em, capitals): only where the tabs do not already name the page, as in Regulamin.
- **Section title** (heading font, 20px, tracking 0.04em, capitals): a table's or a division's name.
- **Body** (text font, 14px; 13 to 16px by density): facts, menus and supporting text.
- **Reading** (text font, 17 to 17.5px, line-height 1.62 to 1.65, at most 780px wide): rules and the privacy policy.
- **Label** (text font, 11 to 12.5px, tracking 0.1 to 0.2em, capitals): tabs, column heads, zone names and section labels.

### Named Rules
**The Whole Name Rule.** A team's name shrinks to its room, then takes two lines, and is cut only when it is 20 letters or longer. It never breaks inside a word. Use `TeamName`, which knows each font's real widths.

**The Steady Numbers Rule.** Every score, time, record and count uses tabular figures, so numbers line up and do not jitter when they change.

**The Any Script Rule.** Capitals and letter spacing may style a label but never carry its meaning, because Chinese has neither. Leave room for text 40% longer than the Polish.

## Layout

**The frame.** From 1024px a 72px column of icons stands at the left with no background. Below 1024px a 60px bar at the bottom opens a sheet with every place. The page sits beside or above it.

**The column.** Pages with tabs share one centred column, up to 1440px, with 16px side margins on a phone and 48px from 1280px. The band of tabs takes 58px at the top, always in the same place.

**Sized by the window.** On a computer a page fills the window's height. Row heights are calculated in CSS from the height left and the number of rows, between a smallest and a largest size. So the first paint is already right and no script measures. A page that cannot fit scrolls; it never squeezes below the smallest size.

**Large screens.** Pages are drawn larger, not wider: zoom 1.15 from 1900px, 1.3 from 2200px and 1.45 from 2500px (Drużyny uses its own thresholds, 1998, 2320 and 2620px). Brackets and the Swiss chart size themselves instead, because Firefox counts zoom twice in their units.

**Narrow forms.** Components change by the width of their own container, not the screen's. A poster's row becomes a stacked phone row below 640px. Drużyny has one column, two from 764px and three from 1320px.

**Rhythm.** Tight inside a row (4 to 14px), wide between columns (28 to 48px). Groups are separated by space and a hairline, never by a surface.

**Check** 1920×1080, 2560×1440, 3440×1440 and 390px wide, in Firefox as well as Edge.

## Elevation & Depth

Pages are flat. Depth comes from the organizer's picture, the drifting lights and thin tonal bands, not from shadows. Only things that stand over the page have a shadow: menus, search, the note on tied teams and the phone's sheet.

### Shadow Vocabulary
- **Menu** (`0 24px 60px -12px rgba(0,0,0,.45)`): the account's menus.
- **Search** (`0 40px 100px -30px rgba(0,0,0,.7)`): the search panel over a darkened page.
- **Note** (`0 12px 32px rgb(0 0 0 / .35)`): the small table that explains a tie.
- **Phone sheet** (`0 -20px 80px -20px rgba(0,0,0,.6)`): a sheet rising from the bottom.
- **Halo** (four layers of the page's colour, 3 to 28px): behind the navigation's word, so it reads over any page.

### Named Rules
**The Flat Page Rule.** If it scrolls with the page, it has no shadow. The prizes' pictures in Nagrody are the one exception, because they show real objects.

**The One Glow Rule.** Under a final there is one calm light, always wider than high and toned down for bright accents. Glow is not a hover effect and not a decoration.

## Shapes

- **Cut corners.** The signature shape: the top left and bottom right corners cut at 45 degrees. The match window cuts 22px (16px on a phone), a bracket's match box 8 to 14px, the captain's button 10px and a team's status mark 8px. The outline is drawn inside the shape, because a clipped border disappears.
- **Slanted stripes.** On Drużyny every team is a stripe leaning 16 degrees in its own colour, with its crest at the foot. Text inside is turned back upright.
- **Folder tabs.** Rounded on top only (10px), standing on a line; the current one is open at the bottom so it runs into the page.
- **Hairlines.** 1px between rows. A 2px accent line, with its name, starts the part of a table whose teams go through.
- **Fading bands.** A live or next match is a band of colour that fades out at both ends, so it never becomes a box.
- **Soft corners** (8px) belong to menus, notes and search. **Full rounding** belongs to avatars, sign-in buttons and small icon buttons.

**The Two Languages Rule.** Things from the match world (matches, teams, their marks) are cut or slanted. Tools of the interface (menus, search, account) are softly rounded. Do not mix them.

## Components

Every control has a visible focus state, usually a 2px accent outline, and a target of at least 44px on touch screens. Small links grow their target with an invisible area, so the text does not move.

### Buttons
Rare and specific: most actions are words that underline on hover.
- **Captain** (blurple, cut corners, 36px high, 44px on a phone): opens Discord. Hover and focus brighten it by 10 and 25%.
- **Sign-in** (full rounding, 44px high): Discord in blurple, Google in white.
- **Text action** (bold, with a small icon): "Oglądaj", "Castuj". Underlined on hover.
- **Primary button:** none exists yet on the new pages. The first screen that needs one designs it here first; the organizer's panel allows exactly one filled button per screen.

### Folder tabs
The one selector inside a page.
- **Rest:** outlined, a little darker than the page (on a light theme, a faint wash of the text colour), muted text.
- **Hover and focus:** full text colour, a lighter fill.
- **Current:** 6px taller, open at the bottom, a 3px accent line on top.
- **Too many:** they scroll in one row, with a fade on the side that has more. A second row is a size smaller.
- **Live:** a small pulsing red dot after the word.

### Navigation
- **Computer:** 24px icons in 48px slots. The hovered icon turns into its word, at once, in the heading font. The column never opens and icons never move. The current place has its icon in the accent colour and a 3px bar at the screen's edge that slides there in 240ms.
- **Phone:** the bar names the current place and tab, shows the live or next match, and opens a sheet with all places as large tiles divided by hairlines.

### Match row
The poster itself: name, crest, score or time, crest, name, mirrored around the centre, with a quiet line of facts under the score.
- **Live:** a red band between two fading hairlines, the loudest row on the page.
- **Next:** the same band in the accent colour, quieter, and only when nothing is live.
- **Played:** the winner in the mark colour, the loser grey with a dimmed crest.
- **Replayed:** the whole row at half strength.

### Match box
A match in a bracket or the Swiss chart: two rows with cut corners and a drawn outline, filled with 7 to 8% of the text colour.
- **Hover and focus:** the fill and the outline get stronger, and the boxes its teams come from and go to are outlined while the rest dims.
- **Won row:** a 20% band of the mark colour. **Final:** tinted with the accent. **Live:** red fill, pulsing outline.
- **Open place:** the crests of the teams that can still come.

### Standings table
Open rows with hairlines, cut into named parts ("Ćwierćfinały", "Odpadają") by what waits for the teams.
- The rows share the window's height, from about 32 to 92px, and crests and numbers grow with them.
- The whole row is the link; hover is a faint wash.
- Points are the largest number. A dotted underline on shared points opens a note that explains the order.

### Match window
A nearly full-screen sheet with cut corners over the page (a sheet from the bottom on a phone). The fixture is at the top, the games stand side by side below, divided by hairlines. On a light theme its face is the tournament's own picture under a thin veil.

### Team stripes
The selector on Drużyny. The chosen stripe widens into the team's header, always dark whatever the theme, and the crest grows out of its stripe. On a phone it is a row to swipe.

### Text field
A line, not a box: transparent, with a 2px underline that turns to the accent colour on focus.

### Motion
- **"Mgła"** is how pages change: a cross-fade through a 12px blur, about 420ms; a shorter one (220ms) between tabs. Navigation and tabs stay still.
- Hover answers in 90 to 160ms; bars and sheets move in 200 to 260ms with `cubic-bezier(.2,.8,.2,1)`. Nothing bounces.
- Animate only transform and opacity. A blur is allowed only when a page, a window or a team changes.
- With reduced motion on, everything is instant.

## Do's and Don'ts

### Do:
- **Do** take every colour from the theme: `--site-text`, `--site-muted`, `--site-accent`, `--site-line`, `--tournament-mark`.
- **Do** separate things with space, a hairline or a fading band.
- **Do** check every new screen in a dark theme and a light one, with a wide heading font and with the longest team names.
- **Do** use `TeamName`, `TeamLogo` and tabular figures wherever a team or a number appears.
- **Do** calculate sizes in CSS from the container or the window, so the first paint is final.
- **Do** give every touch target 44px and every control a visible focus state with at least 3 to 1 contrast.
- **Do** show a live match in Live Red with its words ("Na żywo"), never by colour alone.

### Don't:
- **Don't** put a box inside a box, or a card around content that can stand on the page.
- **Don't** use green and red for won and lost.
- **Don't** choose a typeface, or design around one tournament's picture, colours or logo.
- **Don't** use the accent as small text; use the mark or the text colour.
- **Don't** repeat a fact the page already shows, or explain what the design can show.
- **Don't** add decorative numbers to headings, or pill toggles with coloured dots.
- **Don't** add a coloured bar beside a table that already has lines.
- **Don't** give the navigation a background, or let the tabs or icons move between pages.
- **Don't** show a loading screen. If a move takes longer than 150ms, a 2px accent line runs along the top edge.
- **Don't** bring in the old site's glass panels, metallic text or hover glows.
