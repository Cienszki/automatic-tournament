# WP-09a: pages that arrive finished

Two parts, both on `wp/09a-teams-schedule`: this file is the first paint (fonts, background, logos); [the teams page, the team and player addresses and the schedule](WP-09a-pages.md) have their own report, with the comparison to the old pages.

## First paint

Written on 2026-12-03 by Opus, on branch `wp/09a-first-paint` (base `31bd2d3`), and completed on the combined branch. The loading gate WP-08 removed used to wait up to 3 s for the theme's fonts and background. Without it, a cold view on a slow network showed text in Arial that jumped to the theme's font seconds later, and the background never came. Now the first paint of pdl-s2's teams and schedule is the finished page except the team logos (and on the schedule the navbar's wordmark, 0.2 s later), and on Wiosenna's only the text in the heading font joins it 0.1 to 0.35 s later. Nothing waits behind a screen.

### Measured

`scripts/measure/filmstrip.ts`: a cold view (fresh context, empty cache) in Edge, 390 × 844 at scale 2, CPU slowed 4×, 1.6 Mbps down, 750 kbps up, 150 ms added to each request. "Before" is the base commit, measured before any code changed. The limits are set on the page's network through CDP and cover the images of other hosts too: no request took less than 152 ms. Medians, 3 runs before and 5 after (every run is in the JSON files). "Before" is the WP-08 trial teams page; "after" is the real pages of the combined branch, which draw more (the teams page: 2.5 times the HTML), so part of the first paint's difference is theirs. The schedule has no "before": it was the old client page.

| | pdl-s2 teams before | pdl-s2 teams after | pdl-s2 schedule after | wiosenna teams before | wiosenna teams after | wiosenna schedule after |
|---|---|---|---|---|---|---|
| First contentful paint | 1104 ms | **968 ms** | **944 ms** | 1116 ms | 1424 ms | 1404 ms |
| Last font file arrived | 3933 ms (last one text uses 2294) | **680 ms** | **682 ms** | 5726 ms | **1328 ms** | **1301 ms** |
| All text in its font | 2.3 s | 1.04 s | 0.97 s | 5.7 s | 1.57 s | 1.72 s |
| Text seen in a wrong font | for 0.8 to 1.6 s | never | never | for 4.1 to 5.2 s | never | never |
| Background image | none | none | none | not within 7 s (23.8 MB: at least 119 s) | preview at 0.55 s (first frame), sharp at 5.0 s | preview at 0.53 s, sharp at 5.4 s |
| Cumulative layout shift | 0.0024 to 0.0033 | 0.0004 | 0.0004 | 0 | 0 | 0 |
| Font files, transferred | 4, 88.7 kB | 3, 36.9 kB | 4, 49 kB | 3, 142.5 kB | 2, 69.7 kB | 2, 69.7 kB |
| Navbar logos | 208 kB | 12 kB | 12 kB | 1,255 kB | 34 kB | 34 kB |
| Team logos of the page | 6 MB | 88 kB (12) | about 75 kB (10) | 23 MB | 276 kB | 158 kB |
| Preload warnings | none | none | none | none | none | none |

The 0.0004 is the sign-in button that comes after hydration. Wiosenna's first paint is later than before because its fonts and preview now load together with the style sheet instead of after it, and the page is bigger; what it paints is the finished page, not one that changes for 5 s. At that moment the text in Logik Extended Bold is still blank, for 0.1 to 0.35 s (the file is there, the slowed CPU is busy with the page).

The next three points were measured on the first-paint branch with the trial teams page; the combined pages load the same fonts.

- `/letnia/teams`: fonts in use at 3010 ms before, about 1410 ms after (first paint 1160 → 1304 ms); `/seed-liga/teams` (Geist, what a new tournament has): 1363 ms, 70 ms after its first paint. `/pdl/teams` redirects to pdl-s2 and behaves like it: first paint 1000 → 952 ms, no font after it.
- At 400 kbps and 400 ms latency: pdl-s2 paints everything at once at 3.5 s, Letnia's text follows its first paint by 0.4 s, Wiosenna's title by 0.95 s. No text changes font.
- 12 addresses at 390 and 1366 px (moved, old and 404 pages): no font is requested twice, every preloaded font is used, no console warning.

**The preloads against the real pages** (combined branch; teams and schedule of pdl-s2, wiosenna, letnia, pdl with `?noredirect=1`, and the four seed tournaments, at 390 and 1366 px: 32 views): every preloaded file is used, none is loaded twice, none that the page loads is missing from the preloads, no warning. One was missing at first: the schedule's first screen has bold text (the series length of a match to come, the live and playoff badges), which Oxanium keeps in a file of its own. The schedule page preloads it when the round it opens on has such a match (`opensWithBoldText`), so pdl's finished season does not.

**Filmstrips** (`WP-09a/`): `pdl-s2-teams-before.webp`, `wiosenna-teams-before.webp`, and `-after.webp` of both tournaments' teams and schedule (every 250 ms to 5 s, the run with the median first paint), and `*-after-fine.webp` (every 50 ms from 0.85 to 1.8 s). The numbers of every run are in the JSON files beside them.

**What this does not measure.** `next start` speaks HTTP/1.1 and answers from the machine itself. Edge shares the throttled bandwidth equally between the requests of six connections, so a low-priority script slows a font as much as anything; on Vercel (HTTP/2, one connection) styles, fonts and the preview go first. The optimizer's copies were already made, as on a CDN after the first visitor; making one from the 23.8 MB original took about 3 s here.

### What was built

- **One table of the site's fonts**: `src/features/tournaments/domain/font-files.ts` (family → weights → file, the `--font-*` variables, the address, the browser's weight matching). `scripts/tools/fonts/build.ts` writes `src/app/fonts.css` from it (`@font-face`, fallbacks, variables); a test fails when the file is out of date. The address in the rule and in the preload come from one function. `next/font` now declares only Space Mono (the card game) and Neon Bines; its second copies of Logik (1.2 MB in `src/app/fonts/logik`) and the `geist` package are gone.
- **Preloads** (`domain/first-screen.ts`, called by the tournament layout with `preload` from react-dom): the files the theme's text uses at 400 and 500 (the navbar's weight) and its heading font at 900 (the page title), once each. The readable and rules roles are not on every page's first screen, so they are not preloaded. pdl-s2 and pdl: Oxanium Regular, Medium, ExtraBold; wiosenna: Logik 6, Logik Extended Bold; letnia and a theme without fonts: Geist.
- **A font no text used**: every page downloaded Logik Extended Thin (38 kB), because the navbar's bar named it although the theme's text font wins on every label. The bar now takes the text font when the theme has one, so the file is not asked for.
- **Fonts an organizer adds.** An uploaded file is preloaded at the address of its own `@font-face`, which passes the same checks as before (https only, no character that could leave the CSS; the family through `safeFamily`). A Google font cannot be preloaded, because Google's style sheet names the file per browser; the layout opens the connections to `fonts.googleapis.com` and `fonts.gstatic.com` early instead, only when a role of the theme uses one. Both show with `font-display: fallback`.
- **Fallbacks of the same size.** Each file has a fallback from Arial (Arial Bold for the bold ones, Courier New for Space Mono; Roboto and Liberation Sans where there is no Arial) with `size-adjust` and the ascent, descent and line gap computed from the files by `scripts/tools/fonts/metrics.ts`, which reads woff2 and OpenType without a dependency. It stands in only for characters the font has (`unicode-range`), so Cyrillic or Chinese names keep their normal size.
- **`font-display: block`** for the site's fonts (a deviation, below).
- **Background**: `components/chrome-images.ts` (server) and `TournamentBackground.tsx`. An upload on Firebase Storage goes through Next's image optimizer, which `next.config.mjs` already allowed for that host. A preview (640 px, 6 kB for Wiosenna) is loaded at high priority and is in the first frame; the sharp image (1200, 2048 or 3840 px) is asked for after the layout and laid over it. The theme's gradient is painted below and the overlay above from the start. No script, no fade, nothing hidden. An image from another host is loaded as it is at high priority; `background-size: auto` stays a CSS background with a preload.
- **Navbar logos** go through the optimizer too, at the size shown (`components/NavbarLogos.tsx`): 1.3 MB of logos shared the bandwidth with the fonts. If the optimizer refuses an image (SVG, the plan's limit), `src/ui/resized-image.tsx` shows the original; tried with every optimizer request answered 402.
- **Team logos** (teams page, schedule, match dialog: `src/ui/TeamLogo.tsx`, `src/ui/image-copies.ts`): one copy 256 px wide wherever a logo stands (no box is wider than 96 px, so it fits a dense screen), so a visitor loads it once for all pages. Lazy and at low priority: a logo is asked for after the layout, near the window, and never competes with fonts, styles or the preview. If the copy fails the original is shown, and if that fails the team's first letter, also when it failed before the page's script ran and also without the optimizer; tried in Edge with every copy answered 402 and with the originals blocked too. Player pictures are not on these pages; a caster's is a 24 px picture from a profile and stays as it is.
- **Smaller teams page**: the role icons are drawn once per page and referred to (`<use>`), and a roster line's styles are in the style sheet. Pixel-identical (18 full-page screenshots). Wiosenna teams: HTML 465 → 318 kB (32.7 → 30.4 kB gzipped), client-navigation payload 236 → 160 kB (18.5 → 16.5 kB gzipped); pdl-s2 265 → 188 kB and 136 → 96 kB (13.7 → 12.3 kB gzipped); Letnia's payload 260 → 169 kB (17.2 → 14.7 kB). A third less to parse and store, about a tenth less to transfer. Compressed it is small either way, so no client rendering.
- **Caching**: `/fonts/*` is cached for a year (its addresses carry a version; a public file was revalidated on every view before) with a CORS header for an asset origin; resized images for 31 days.

### The font files

Converted with fontTools; every glyph, character and layout table is kept (compared before and after), no subsetting. Geist is split by character into two files that together hold all 649 characters, so Latin text does not wait for Cyrillic; its `unicode-range` is computed from the files. 23 files: 2,497 kB → 897 kB.

| File | TTF (gzipped by the server) | woff2 |
|---|---|---|
| Oxanium, each of 7 weights | 29.5 kB (16.6) | 12.1 to 12.4 kB |
| Logik 6 | 88.5 kB (39.0) | 26.4 kB |
| Logik Extended Bold | 148.9 kB (66.6) | 44.4 kB |
| Logik Wide Black | 154.0 kB (67.7) | 45.4 kB |
| Logik Extended Thin (navbar, `.font-logik`) | 91.1 kB (38.8) | 25.9 kB |
| other Logik files | 88 to 99 kB (38 to 47) | 25.6 to 34.8 kB |
| Space Mono, 2 weights | 98 kB (46) | 35 kB |
| Neonderthaw / Tilt Neon | 275 / 582 kB (115 / 343) | 90 / 266 kB |
| Geist (variable) | 57 kB (woff2 before) | 33.4 kB Latin, 34.5 kB the rest |

**Licences (for the owner).** Oxanium, Space Mono, Neonderthaw, Tilt Neon and Geist are SIL Open Font License; converting and splitting them is allowed (Geist's licence text is beside its files). **Logik** says "Copyright 2019 by Paulo Goode. All rights reserved" and carries no licence text: it needs a webfont licence, which the repository cannot show. The conversion does not change that (the TTFs were served publicly before), but a desktop licence usually forbids web use and conversion alike. **Mitchell** says "DEMO Version - Personal Use Only" and **Neon Bines** "personal use"; both lack the Polish letters. They were left as they are. A public, paid platform should not offer Logik, Mitchell or Neon Bines to organizers without licences.

### Decisions, and what was weighed

**`font-display`.** The preloaded files arrive at or just after the first paint, and a browser needs a moment to use a font even when its file is there, so `swap` still drew one to three frames in another font. Measured on the same build, three runs each:

| | `swap` | `fallback` | `block` |
|---|---|---|---|
| Letnia, Geist (file there before the first paint) | 1 frame in Arial, then a jump | no jump, text 0.1 s after the first paint | the same, sometimes with the first paint |
| Wiosenna, title (file 0.1 s after the first paint) | Arial, then a jump | Arial, then a jump when the file is more than 100 ms late (2 of 3 runs) | no jump, the title 0.1 s after the rest |

`block` is the only one without a jump in every run. Its price is blank text while a font is late, 3 s at most; measured: 0.1 s on slow 4G, under 1 s at 400 kbps. **This differs from ADR-08** ("font-display: swap … text is never hidden while a font loads"), which was written for the whole text waiting on unpreloaded files. The owner's criterion (no font jump) decided; it is one constant, `FONT_DISPLAY` in `font-files.ts`, and changing it to `fallback` needs `npx tsx scripts/tools/fonts/build.ts` and nothing else. Uploaded and Google fonts can be any size and come from other hosts, so they use `fallback`: hidden for 100 ms at most.

**A wide font's fallback is ugly.** Logik Extended Bold's fallback is Arial Bold at 135%: the layout stays, the letters are too tall. With `block` it appears only after 3 s.

**The optimizer's cost on Vercel Hobby** ([limits](https://vercel.com/docs/image-optimization/limits-and-pricing), read on 2026-12-03): 5,000 transformations, 300,000 cache reads and 100,000 cache writes (units of 8 kB) a month; above that new images answer 402, which shows the original here, and copies already made keep working. A transformation is counted on a cache miss or a stale copy, hence 31 days of caching: Firebase Storage answers `private, max-age=0`, and with Next's default (60 s) every image would count again and again.

| Per active tournament and month (AVIF; a browser without it adds the same again in WebP) | Transformations | Cache writes (8 kB units) |
|---|---|---|
| Team logos, one width | 1 per team: 12 (pdl-s2) to 26 (Letnia) | about 2 per team |
| Background: preview and three widths | 4 | about 160 (Wiosenna) |
| Navbar logos, two widths each | 4 | about 8 |
| **Wiosenna, 22 teams with a background** | **30** | **about 210** |

So about 165 active tournaments with backgrounds (about 190 without) before the 5,000 are used, and before the cache writes matter. The limit that binds first is another one: every copy is a Vercel CDN request (1,000,000 a month, COSTS.md), where the originals were Firebase's. A cold view of a teams page asks for 5 to 22 logos, a schedule 10 to 11; the browser keeps them for 31 days, so a returning visitor asks for none. On Pro a transformation is $0.05 to $0.08 per thousand. Firebase's egress falls by 23 MB (teams) and 23.8 MB (background) per new Wiosenna visitor. An image over 8192 px in either direction is refused by Vercel and shown as the original. Copies made at upload (WP-18) end all of this.

**No fade-in.** CSS cannot know when an image has arrived, and a script or a delay would hold back a cached image. The preview makes it unnecessary.

### Left for later

- **Letnia's team logos**: 26 imported addresses that no longer answer (letters are shown, as before); each visitor asks for a copy and then the original for nothing. The import should drop or replace them.
- **Logos elsewhere** (groups, home page, stats: the old components) still load the originals; they take `TeamLogo` as their pages move.
- **The first visitor after a theme is saved, or after 31 days without one,** finds the optimizer without the background's copies and gets the preview late: 2.7 s measured with the 23.8 MB original. The command that saves a theme (WP-18) should ask for the preview and the three widths once, so that no visitor is the first.
- **Uploads** (WP-18, `platform/files`): make the copies and a preview once, at upload, and cap the size; then neither the optimizer nor its limit matters.
- A language written in another script also needs its part of Geist preloaded (`Geist-Variable-other`); the locale is known in the layout.
- The white page before the first paint is the browser's; nothing can be drawn until the style sheet (28 kB gzipped) is there. WP-11 owns its size.
- Pages outside a tournament (`/creator`, `/organizer`, the prototypes) preload no font. `next/font` preloaded Geist there on Linux builds; they show their text when the file arrives.
- `SpaceMono-Italic.ttf` and `SpaceMono-BoldItalic.ttf` in `public/fonts` are used by nothing, before and after.
