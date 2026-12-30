# Product

<!-- impeccable:product-schema 1 -->

This file describes the new platform built on the `overhaul` branch, not the old site that production still serves. It holds the lasting facts about the product. The documents in `docs/overhaul/` hold the detail, and `docs/overhaul/STATUS.md` says what is built today; when this file and a newer owner decision there disagree, the decision wins and this file is corrected.

## Platform

web

## Users

Who comes first depends on the place (owner, 2026-12-30). On the public site, `/<tournament>`, players and fans win a conflict. In the admin panel, `/<tournament>/admin`, and in the creator wizard, the organizer wins.

**Players and fans** follow a Dota 2 league: when matches are played, results, tables and brackets, teams and players, statistics. They also play Pick'em, Fantasy and the card game where the organizer has them on. Most are gamers on large desktop screens (1920×1080, 2560×1440, 3440×1440); the rest are on phones.

**Organizers** run a tournament for a Discord community or a small league. A new one has used Challonge, Battlefy or a spreadsheet, has never seen this product, and must get from sign-up to the final without help. An experienced one wants to start the next edition quickly and otherwise be left alone. Both use the same screens; there is no simple or advanced mode.

**Others with a job to do:**
- Captains register a team, keep the roster valid, agree match times and ask for stand-ins.
- Co-admins and referees help an organizer; a referee sees only what match evenings need.
- Casters find a match to cast and get into its lobby.
- The platform's super admin (the owner) keeps the platform healthy in a separate place, `/platform`, that organizers never see.

## Product Purpose

The product runs Dota 2 tournaments: registration, scheduling, groups, Swiss and playoff brackets, lobbies, results, statistics, fantasy, Pick'em, a collectible card game and tools for casters. It began as the site for Polish leagues (PDL, PDL S2, Wiosenna, Letnia). The goal is a public platform on which any organizer can create a tournament and run it the way those leagues are run, with up to thousands of tournaments at once.

Success means:
- a new organizer creates a tournament and runs it to the final without help, and wants to use the platform again;
- a season runs almost without the organizer, who confirms a few steps and is contacted only when a decision is needed;
- cost, speed and admin work do not grow with the number of tournaments in ways the project cannot afford.

## Positioning

Three reasons for an organizer to choose this platform, in order of importance:

1. **Automation.** The platform's own bot creates the Dota 2 lobbies, and results are reported automatically. Creating the tournament in the wizard should be nearly all the work an organizer does.
2. **A look each organizer can make their own,** starting from a complete theme and going as far as their own domain.
3. **Things for viewers:** statistics, Fantasy, Pick'em, the card game and caster tools.

The owner believes no competitor reports results automatically. That has not been confirmed here, so do not publish it as a fact.

## Operating Context

- **A season:** wizard, registration, drawn groups and a generated schedule, match evenings, playoffs, the end of the season. A tournament can be at any of these stages, and every screen must work at each one, including before the first match and after the final.
- **Dota 2 client:** matches are played in lobbies there. Each organizer creates their own league in the client and gives its id to the platform. A season cannot start without that id. Creating the league is the one step the platform cannot do for them.
- **Discord:** where communities live. It is used for sign-in, notifications and announcements. Google sign-in is also available, and one account serves every role.
- **OpenDota:** source of detailed statistics. A game's winner is shown as soon as the bot sees the game end; the details follow later.
- **Match times** are either fixed by the organizer or agreed by captains within each round's window.

## Capabilities and Constraints

**State on 2026-12-30.** The old site is live and serves the leagues. On the new platform, Terminarz, Tabela, Drużyny, Regulamin, Nagrody and Prywatność are real pages. Statystyki, Start, Pick'em, Fantasy, the card game and Moja drużyna still open the old pages. The new organizer panel, the wizard, automatic results, themes, custom domains and the six languages are designed or planned, not built. Do not describe them as working.

**Structure**
- `/<tournament>` is for players and fans, `/<tournament>/admin` for the organizer. Beside them are only the creator, the caster corner and the super admin's place.
- Every place, team, player, match and stats page has its own address, in English.
- The new platform replaces the old site in one switch, once the owner has tested all of it on staging.

**What organizers can and cannot change**
- They own fonts, colours, logos, hero media and descriptions. No page may be designed around one tournament's files, colours or typeface.
- They cannot change page layout, spacing, the type scale or text colours, and they can never add their own CSS, HTML or scripts.
- Themes are complete, named sets of values. Users can save and share their own. Premium themes are built by the platform.

**Technical**
- Next.js and React, PostgreSQL (hosted on Supabase), and Firebase for sign-in and files only.
- Free or basic service plans until there is income.
- Production serves live leagues, so it does not change until the new platform is ready.

**Language**
- Polish first. Polish, English, Russian, Ukrainian, Spanish and simplified Chinese at the public launch. Layouts must survive text about 40% longer than Polish, and Cyrillic and Chinese names.
- Tournament, team, player and theme names may be in any script.
- Fixed product words: tournament, organization, team, captain, match (a series), game (one Dota game), stand-in, lobby.
- Polish copy uses "drużyna", never "zespół". Dota terms stay in English (Ancient, Tormentor, gank).

**Undecided**
- The platform's name (see Brand Commitments).
- Plans and prices. Known so far: the organizer's own domain and premium themes belong to the most expensive plan; basic themes are free.
- Whether a paid plan may remove the platform's mark from the footer.
- Other games: possible far in the future, nothing is built for them now.

## Brand Commitments

- **The platform's name is an open decision** (owner, 2026-12-30). `dota2inhouse.pl` is the current address, not a confirmed brand for the international launch. Do not design a logo or identity around it.
- **Tournaments have their own identities.** PDL, PDL S2, Wiosenna and Letnia are the owner's tournaments and the first real examples; their looks are not the platform's.
- **Voice of the interface:** plain and short, in sentence case. No text that explains what the screen already shows.
- The product should feel like a crafted product or a game client, not a generic web page.
- A theme may not use another company's name, characters or artwork.

## Evidence on Hand

- **Real tournaments:** Letnia, PDL, PDL S2 and Wiosenna, imported into the new database with their teams, matches and games. PDL S2 is the real-world test season.
- **Pictures of the live screens,** approved by the owner on 2026-12-03: `docs/overhaul/SCREENS.md` and `docs/overhaul/screens/`.
- **The approved public navigation and page designs:** `docs/overhaul/NAVIGATION.md`.
- **The organizer's journey and screens,** as a design that no outside organizer has tested yet: `docs/overhaul/ORGANIZER_UX.md`.
- **Logos and other files:** `public/`.

Not available, and not to be invented: testimonials, organizer case studies, visitor numbers, prices, time saved, and comparisons with competitors.

## Product Principles

1. **Automate first, ask only for decisions.** If an organizer would need a "synchronize" or "recalculate" button, the platform has a bug. Automatic actions stay visible, and can be undone where that is possible.
2. **Defaults are decisions.** Someone who changes nothing gets a tournament that works.
3. **Show each fact once and teach through the design.** One home for each fact and setting, no redundant or explanatory text, one clear next step.
4. **The organizer owns the look; the platform guarantees that it stays readable and well made.** Every page must hold up with any theme, any name and any supported language.
5. **Promise only what the product does.** Promotional material never claims more than works today.

## Accessibility & Inclusion

The standard is **WCAG 2.1 AA for the whole product:** the public site, the admin panel and the wizard (owner, 2026-12-30). That includes full keyboard use and labels for screen readers. A gap is a defect.

What this means in practice, together with the rules already in `docs/overhaul/ORGANIZER_UX.md` 6.3:
- Contrast: body text 4.5 to 1, large headings and numbers 3 to 1, state marks 3 to 1. A theme that fails cannot be published.
- Buttons have a hit area of at least 44 by 44 px and a visible focus ring.
- With reduced motion on, page changes are instant and decorative effects are off.
- Colour is never the only sign of a meaning, as AA requires; organizers also pick their own colours.
