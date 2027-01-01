# WP-09g: Regulamin, Nagrody and Prywatność

Written on 2026-12-29 by Opus, on branch `wp/09g-content`. The three pages left `(legacy)` and stand in the frame of `NAVIGATION.md`, server-rendered from PostgreSQL. Regulamin and Prywatność are the prototype's text screens, Nagrody is "Wyścig" with the full list of rules (`prototypes/navigation/PRIZES.md`, "The decision").

## What was built, and where

- **`src/features/content/domain`** (pure, tested): `rulebook.ts` (sections with an address, rules numbered by the function the assistant's route uses, "pkt. 2.4" as a link), `examples.ts` (which example questions the rulebook can answer), `prize-rule.ts` (the four rules, their zod schema, the place read off an old row's category), `contest.ts`, `bracket.ts` and `placings.ts` (teams in the running, final places from the brackets and tables), `leaders.ts` (the best of a statistic, from the stats feature's metrics), `race.ts` (the lines).
- **`queries.ts`**: `getRulebook`, `getPrizeRace`. The statistics come in from the page's `load.ts` (the cached dataset), because only `src/app` may read another feature's queries; they are asked for only when a rule needs them.
- **`components/`**: `rules/` (contents, folding, commentary, the assistant's panel), `prizes/`, `privacy/` (the policy's text; the prototype's screen now shows the same component). Entries: `index.ts` (pure), and one for each page's components (`view-rules.ts`, `view-prizes.ts`, `view-privacy.ts`), so no page loads another's.
- **Pages** in `src/app/[tournamentSlug]/(site)/`: `rules`, `rules/[section]`, `prizes`, `privacy`, all `force-static` and refreshed by tags. The three places had these addresses before, `?rule=` too, so nothing redirects: a section's address answers with its page, an unknown one with 404.
- **Database, migration `0004_prize_rules`** (additive): `prizes` got `rule`, `quantity`, `amount`, `currency`, `image_url`, `winner_team_id`, `winner_steam_id64`, `winner_name`, with checks (money has a currency, one winner at most). SCHEMA.md updated.
- **Wiosenna's seven prizes** are an owner correction of the import (`owner-corrections.json`, kind `prizes`), pictures in `public/logos/wiosenna/prizes/`. A database imported earlier gets them with `npx tsx scripts/import/local-owner-data.ts` (local databases only; it refuses a remote one). Staging gets them with its next import.
- **Seed:** the fact `prizes` puts one prize for each rule, and a hidden one, in `seed-grupy`.
- **For every page of the frame:** `useFrame` is exported from `src/features/site/frame.ts`; a link marked `data-site-own`, or to an anchor of the page shown, keeps its own click; `rulesFonts` in `src/features/tournaments`; `formatMoney` in `src/platform/format`; `src/platform/text` (slugs, and `webAddress`, `httpsAddress`, `pictureAddress` for what people type).
- **Gone:** the old three pages, `RulesAssistant.tsx`, `ruleAnchorId`. The assistant's route `/api/rules-assistant` is unchanged.

## FEATURES "Start and the frame", rows 25 to 29

| # | Row | State |
|---|---|---|
| 25 | Contents, active section lit, numbered rules with links | Built; each section also has an address (`/rules/spoznienia`) and each rule (`?rule=4.3.2`) |
| 26 | Sections fold; commentary on demand | Built; on a phone the sections come folded, so the page opens as its contents |
| 27 | Ask the rules: signed-in, daily limit, history, cited rules, "not covered", disclaimer | Built on the live route. The answer itself was tested with a stubbed route only: there is no Gemini key here |
| 28 | Prizes by category, tiers, hidden left out | Built as the race; the organizer's graphic shows while there is no list |
| 29 | Privacy | Built, the live text word for word |

## Choices and deviations

- **Teams and players** lead to their readable addresses (`site/domain/slugs.ts`, the rule Drużyny uses). A player who has left the team leads to the team's page.
- **Ties.** Players with the same value share the place and stand in order of name, then account. Three are shown; more only when they all share the first place. All first ones are marked.
- **When a place has no holder.** A place shows its team only when the format decides it. Two teams that share 3–4 fill a prize for "3–4"; a prize for "3" alone stays "po finale". In a league only the highest division counts. Group tables are not projected mathematically: a team is out when it is eliminated, rejected or banned, or lost its last bracket match.
- **A rejected or banned team wins no place.** Its place stays "po finale" until the organizer names a winner, and nobody moves up (question 4). A team that was only knocked out keeps its place.
- **A winner the organizer names** belongs to the prizes they named it on: prizes with different winners are different lines, a prize without one stands apart. An account without a name shows as "Nieznany (ID: …)".
- **The final** is the last of the bracket's regular matches. A grand-final reset nobody needed is passed over; a rematch stands for the match it replaces; matches added beside the bracket count nowhere.
- **The organizer's addresses** (pictures, the graphic, Discord) are shown only over https, or as a file of this site.
- **After the final a statistic keeps its best three,** the winner large and marked, as the prototype draws it.
- **MVP of the final** is the most fantasy points in the whole final, as PRIZES.md says; the prototype showed the average of its games.
- **"Deaths" and other statistics where less is better:** the single game counts the most, the average the fewest. A zero is not shown where more is better.
- **A prize's note** is the picture's tooltip (the approved screen shows none). It is visible only on an old free-text row, where it is the prize itself. The note of a money prize is therefore not visible anywhere.
- **Prywatność shows its date at the top** (the prototype hid it, but section 10 of the text promises it). The "© year" line is dropped: it depended on the day.
- **The assistant** asks whether it is switched on only when somebody asks a question. A guest's question waits beside two sign-in buttons and is asked by itself after signing in; the old page opened a dialog. "Not covered" shows the answer with a warning. The limit is the live 500 characters.
- **Between 900 and 1340 px** Nagrody has a narrower layout of its own: the prototype's three columns ran into each other there with a full pool. Rows are never lower than their words.
- **Rules use the organizer's rules font** where they set one, preloaded on these pages only.

## Measured (production build, local)

- Statements on a cold cache: rulebook 2; prizes 1, and the contest 7, whatever the size (tested), plus the dataset's own reads when a rule needs a statistic. Warm: none.
- HTML: `/pdl-s2/rules` 166 kB, `/wiosenna/prizes` 75 kB, `/letnia/privacy` 84 kB. A warm page answers in 3 to 5 ms.
- First-load JS: Next prints 303 kB for Regulamin, 135 kB for Nagrody and 130 kB for Prywatność (Drużyny 132 kB). Regulamin's number includes the sign-in code, which the root layout loads on every page anyway. What a page adds to its layouts, gzipped: 7, 4 and 3 kB of code.
- Filmstrip (cold phone, slow 4G): first paint 0.9 to 1.2 s; layout shift 0; every font of the first screen preloaded.
- Parity (`_parity/content.parity.db.test.ts`): every section and rule of PDL, PDL S2 and Wiosenna has the number, text and commentary the old page printed (Letnia has no rules); every listed prize is there. The policy's text was compared with the old file by a script: no word differs.

## Questions, with what the code does now

1. **The assistant answers from the old rulebook.** Its route still reads Firestore, while the page reads PostgreSQL. They agree as long as the rules are edited on the old site and imported. Recommended: move the route's reading with WP-18, when organizers edit the rules on the new platform.
2. **Should the MVP of the final be the total or the average?** Now the total, so a player who played every game has the advantage. Recommended: keep.
3. **Should the notes of prizes be visible** ("Mysz bezprzewodowa, po jednej dla gracza")? Now a tooltip, which a phone cannot show. Recommended: keep hidden; put what matters in the name.
4. **Should the teams below move up when a winning team was banned?** Now they keep their places and the empty one waits for the organizer. Statistics still count a banned team's players. Recommended: keep; the organizer decides each case.
5. **Letnia, PDL and PDL S2 have no Nagrody page,** because prizes are switched off there, so their address answers 404. Recommended: keep.
