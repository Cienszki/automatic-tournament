# WP-09f: Statystyki, Rankingi and Przygotowanie do meczu

Written by Opus on branch `wp/09f-stats`. This file is the progress list while the package is built and its report at the end.

## Progress

Done:

- Read the designs (NAVIGATION.md 15), the prototype and the live code.
- Shared for Start (WP-10): the hero's figure (`src/ui/hero-figure`), the newest records and the heroes of the radar as pure code (`src/features/stats`).
- The frame of Statystyki: two rows of tabs, the directory of players and teams, the kit; addresses, redirects, routing rules.
- Pages: rankings, leaders, team of the week, achievements, records, chronicle, stories, lab, dossier, stocks, tiers, twins, elo, fingerprints, collection, heroes, draft, meta, matchups.

Next, in this order:

1. Przegląd (`(site)/stats/page.tsx`), with its band, radar and the state before the first game.
2. The three live games moved as they are; the catalogue `src/components/stats-hub/catalog.ts` into `src/features/stats`.
3. Przygotowanie do meczu on PostgreSQL.
4. `entries.mjs`, the site map, search, `docs/DEV_SETUP.md`.
5. Removal of the old home's stats, rankings and preparation, the dataset route and the unused code.
6. Parity for the four tournaments, statement ceilings, Playwright flow 1, visual comparison, filmstrip, report.
