# WP-09h: the phone's navigation, "Arkusz"

Written on 2026-12-29 by Opus, on branch `wp/09h-phone`. Under 1024 px the frame has the owner's choice from WP-89 (`&phone=2`): one bar at the bottom that opens a sheet with every place. WP-09b's stand-in (top bar and tab bar) is gone. The prototype was ported, never imported.

## What was built, and where

All in `src/features/site/components` unless another folder is named.

- **The bar** (`Phone.tsx`, `phone.css`): the current place, under it the current folder tab, an arrow, and the live match. A tap or a swipe up opens the sheet. There is no top bar, so the page has the whole height.
- **The sheet of places** (`PhoneSheet.tsx`): the logo (Start) and the account at its top, every place as a large button (two columns; more on a tablet and on a phone on its side), search at the bottom. The places are the rail's: `phonePlaces` in `domain/navigation.ts`, Start always first. It is a native modal dialog: the keyboard and a screen reader stay in it, Escape closes it, and the focus returns to the bar.
- **The account** (`Account.tsx`, `AccountMenus.tsx`): sign-in, or the menu and the notifications, in a second sheet over the first. What is in it is the rail's own content.
- **The live match** (`PhoneLive.tsx`), from `useLive()`: crests and score, a link that opens the match window. For several matches it says how many and opens a list. It stands in the first HTML when the page was drawn with it; one that starts later fades in, and moves nothing but the arrow.
- **Back closes what is open first** (`layers.ts`). Each open sheet, and search, has a history entry of its own at the page's address. Closing it in another way takes the entry out again, and a move takes the entry's place, so Back never stops at a page for nothing. On a computer nothing is written to the history.
- **One drag** (`use-sheet-drag.ts`) for the sheets and the match window: from the head always, from the content while it stands at its top. `use-page-lock.ts` moved here from the match window; both use it.
- **Swipe between teams** (`src/features/teams/components/TeamsSection.tsx`): it leaves alone whatever scrolls sideways under the finger. Chrome and Edge also took the swipe as "forward" in their history and undid the move; `overscroll-behavior-x: none` on Drużyny stops that.
- **Safe areas and heights:** the bar, the sheets and the match window keep clear of `env(safe-area-inset-*)` (`viewport-fit=cover` in the `(site)` layout). Terminarz's poster is sized by `svh`, so it does not change while the browser's address bar goes.

## FEATURES "Start and the frame"

| # | Row | State |
|---|---|---|
| 22 | Phone: hamburger menu, sticky header with the bell | Dropped on the pages of the frame, as decided; the bell's count is on the arrow (a dot) and on the avatar in the sheet. The old pages keep their navbar |

## Every visitor

`phone.test.tsx` draws the sheet for a guest, a signed-in visitor, a player, a caster, an organizer, and a caster who plays with everything on (ten buttons: Start and nine places), and the account's rows for each. A captain has a player's places; the dot of an open task waits for WP-17. Signing in as a person is not possible in a local browser (WP-38), so only the guest was seen on a page.

## Measured (production build, `build-offline`, Edge with touch)

- **Sizes:** 320, 360, 390, 430, 768 and 1023 px wide and 844×390: no sideways overflow, the content's end always above the bar.
- **Targets:** every button and link of the frame, Terminarz, the match window and Drużyny is at least 44 px, counted by what a finger hits (small words have an invisible area around them). Exception: the bars of a player's history chart (18×260 px); the panel says the same numbers in words.
- **Room:** all ten buttons fit without scrolling in the sheet at 320×568, 360×740, 390×844, 844×390, 768×1024 and 1023×768 (measured by adding the missing buttons to a guest's sheet).
- **First view on a slow phone** (`filmstrip.ts`, one run each): first paint at 1.2 to 1.7 s, layout shift 0, no preload warning. No unpreloaded font file loads: on PDL S2 weights 400, 500, 700 and 800, all preloaded; Oxanium SemiBold no longer.
- **Requests:** opening the sheet asks for the places it shows (their pages, prefetched), nothing of its own. A move from it to Drużyny took 53 ms. No statement and no endpoint was added.
- **First-load JavaScript** by Next's table: 305 kB for `/schedule`, 315 kB for `/teams`, 302 kB for a team.
- **Flow 1:** 46 passed, 6 skipped (the phone's five on a computer, the keys on a phone).

A build for local pages needs `NEXT_PUBLIC_UPLOAD_BUCKETS` at build time as well as at start. Without it Drużyny reports a hydration error (React 418), because the server resizes logos and the browser does not.

## Changes of behaviour

- The phone has no top bar and no tab bar. The account and search are in the sheet.
- The match window can be pulled down by its content too, and closes after 90 px (before: its head only, 110 px).
- The match window, the live line, the dates of Terminarz and the numbers of a team have larger targets on a phone; the results of a played match stand in rows of 44 px.
- Back closes search on a phone.
- The computer's frame is unchanged: its positions are the pinned ones of flow 1.

## Deviations from the prototype

- **Only a live match stands in the bar.** The prototype also shows the next match and "Zapisy · n dni" there. The package names the live match only, and the pages say the rest.
- **The arrow's dot** also stands for new notifications: the bell's count left the screen with the top bar.
- **Weight 700** where the prototype has 600, so the bar needs no font file that is not preloaded.
- **"Tabela" stays "Tabela"** (the prototype says "Drabinka" for a Swiss tournament): one list of words for the computer and the phone.
- A swipe up opens the sheet as the finger leaves the screen, not during the move: only then does Chrome let Back close it.
- On a tablet and on a phone on its side the places stand in more than two columns.

## Not checked

A real phone: Android's own Back gesture, iOS Safari and its safe areas. Playwright has Back, touch and sizes, not the system's gestures. A screen reader was not run; names and roles are tested.

## Questions, with recommendations

1. **The next match and the end of sign-ups in the bar**, as in the prototype, when nothing is live? Recommended: no, the bar stays calm and Start (WP-10) says both.
2. **"Drabinka" instead of "Tabela" on a Swiss tournament?** Recommended: keep "Tabela" everywhere, or change the word on the computer as well.
3. **Pages that are none of the places** (Regulamin, Nagrody, Prywatność) show "Miejsca" in the bar, as in the prototype. Recommended: keep it; the page's own title says where one is.
