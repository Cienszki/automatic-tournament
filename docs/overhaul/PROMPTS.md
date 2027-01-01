# Session prompts

**How the overhaul is worked on (owner, 2026-11-23).** One step per session, because a long session gets expensive. The owner opens a new session, pastes the step's prompt (one message, sometimes a second with answers), the session does the step, and its last message says the step is done and which prompt to paste next. Start every session with Claude Code opened in the worktree folder `.claude/worktrees/overhaul`, so the agents in `.claude/agents/` load. Model: **Opus 5.5** for the session, implementers and reviewers; explorers run on Sonnet (Fable can no longer be used). Effort: `high`.

Two rules every session keeps:
1. **The step log below is always true.** A session marks its step done there before it ends. This is the most important rule.
2. **The prompts are always current.** When a step changes a design, a file name, the order or what a later step needs, it updates the later prompts in this file in the same session.

---

## Step log

| Step | What | State | Result |
|---|---|---|---|
| S0 to S3 | Groundwork, architecture, organizer experience, card game | done 2026-11-13 to 14 | See "Sessions" in `STATUS-HISTORY.md` |
| S4 | Business and marketing | not started | Optional; prompt at the bottom |
| S5 | Implementation up to stage 1 (WP-04, 05, 12, 13a, 20, 32; card game WP-50 to 55, 64, 65) | done 2026-11-13 to 17 | Merged into `overhaul` |
| S6 | Stage 1: WP-03 environments, WP-33 import, WP-66 part 1, WP-06 local half | **done 2026-11-23** | WP-03, WP-33 and WP-66 part 1 merged; WP-06 local half built and reviewed on `wp/06-hosting-trial`, waiting for the staging run; questions 41 to 43 for the owner |
| S7 | WP-06 staging run and the hosting decision | **done 2026-11-24** | Go with changes: Vercel Hobby `fra1` and Supabase Free Frankfurt; warm pages about 30 ms TTFB and 100 ms LCP, fresh 0.4 to 0.7 s after an invalidation; the transaction-pooler hang fixed; WP-06, WP-15b (cached stats dataset) and WP-06b (`/api/v1` routing) merged |
| S8 | WP-15 statistics | **done 2026-11-23** | Merged: one `computeTournament` over all rows, 11 tenant-scoped reads in one snapshot, nothing combined stored, 55 ms on Wiosenna; pdl-s2 equals the published numbers, Wiosenna differs only where listed. Caching waits for WP-06 (S7) |
| S9 | The owner's answers to questions 41 to 43, and decisions 15 to 17 (themes, league import, other games), folded into the design | **done 2026-11-26** | `ORGANIZER_UX.md` (match day without the bot, match page, themes), `ROADMAP.md` (11 packages revised, WP-67 theme library and WP-68 league import new, "Later"), `CONVENTIONS.md` 13, ADR-18; WP-46a (support queries) and WP-33b (owner corrections in the import) merged; question 44 open with recommendations |
| S10 | WP-07 platform kernel | **done 2026-11-30** | Merged after an Opus review (merge after small fixes, all applied, then a second pass: merge): `defineCommand` with permission, audit and jobs in one transaction, codes not text, `tagsForChange`, drafts leave the cached lookups, ops invalidation and probe endpoints for `scripts/measure`, boundary lint proven failing, a ratchet in CI |
| S11 | WP-08 server-rendered shell | **done 2026-12-01** | Merged after an Opus review (merge after small fixes, all applied; second pass: merge): server layout through `platform/tenancy` in 2 statements, old pages in the `(legacy)` route group, no loading gate, no Firestore or full catalogue in the shell, unknown slug 404, no font preloads, preview image, Playwright flow 1 (`npm run flow:shell`). Open: a made-up slug's 404 is stored; 43 site requests per cold view |
| S12 | WP-09a teams and schedule | **done 2026-12-03** | Merged after an Opus review (merge after small fixes, all applied; second pass: merge). First paint: preloaded woff2 fonts and a background preview, no font jump and no late background on a throttled phone (filmstrips). Teams, schedule with its match dialog, team and player addresses on PostgreSQL; a parity test compares every field with the old pages for all four tournaments, 0 differences without a proven cause. Question 46 for the owner |
| S12b | WP-69 navigation prototypes | **done 2026-12-10** | Merged: eight navigations of the public site at `/prototype/navigation` on the four imported tournaments, every state and visitor in a picker; concept board of twenty ideas and actions to targets in `docs/overhaul/prototypes/navigation/CONCEPTS.md`; Opus review played them (merge after fixes, all applied) |
| S12c | WP-70 relics out | **done 2026-12-17** | Merged after an Opus review (merge after small fixes, all applied): SCREENS.md 4.1, news and caster versions 2 to 5 gone, old addresses redirect; `check:unreachable` starts from addresses with reasons and API routes with real callers (`scripts/tools/entries.mjs`); site map lists home and rules |
| S12p | Polishing the chosen navigation prototype (v10 with rail 23, Pasy, Plakat, Typografia) | done 2026-12-21 | Pages mode chosen; the owner's and the orchestrator's fixes built in WP-80 to WP-85 (merged), written up in CLASSIC.md "Round 7" with what is still open |
| S12d | The owner's choice of navigation, folded into the plan | **done 2026-12-21** | `NAVIGATION.md` is the design (v10 after S12p, Mgła, Herb, Wiosenna by match days, Pick'em and Fantasy in the rail); ROADMAP: WP-09b to 09g one package per place, WP-10 Start, WP-86 season moments, WP-87 Pick'em and WP-88 Fantasy remade, WP-16 narrowed; prompts S13 to S20 (design rounds before builds, owner 2026-12-21); question 47 answered the same day (phone navigation to be chosen from WP-89's prototypes) |
| S13 | WP-09b the frame, WP-86 season moments, WP-89 phone navigation prototypes | **done 2026-12-22** | All three merged after Opus reviews and fixes: the frame (rail, folder-tab band, search, keys, Mgła, phone stand-in) around Drużyny and Terminarz in `(site)`; `npm run db:moment` (copies of Wiosenna and PDL S2 left); five phone navigations at `&phone=1..5`; question 48 for the owner |
| S14 | Design round 8 (WP-90) in the prototype: Terminarz and the match sheet, Drużyny, Tabela, Regulamin, Nagrody, Prywatność, the phone | **done 2026-12-29** | Every page approved and recorded in `NAVIGATION.md` section 15; Nagrody is "Wyścig", the phone's navigation "Arkusz"; merged |
| S15 | Build WP-09c Terminarz and the match sheet, and WP-09e Drużyny, as approved | **done 2026-12-29** | Terminarz, the match window, Drużyny, a team and a player are real pages, each reviewed and merged; reports `spikes/WP-09c.md`, `WP-09e.md` |
| S16 | Build WP-09d Tabela, WP-09g Regulamin, Nagrody, Prywatność, and WP-09h the phone's navigation, as approved | **done 2026-12-29** | Tabela and Drabinka, Regulamin, Nagrody ("Wyścig" on stored prize rules), Prywatność and the phone\'s "Arkusz" are real, each reviewed and merged; reports `spikes/WP-09d.md`, `WP-09g.md`, `WP-09h.md`; question 49 for the owner |
| S17 | Design round 9 (WP-91) in the prototype: Statystyki's Przegląd and Start | **done 2026-12-31** | Both approved and recorded in `NAVIGATION.md` section 15; the other stats pages moved to S17b (owner) |
| S17b | Design round 10 (WP-98) in the prototype: the other stats pages, Rankingi and Przygotowanie do meczu, page by page | **done 2026-12-31** | Nineteen stats pages and Przygotowanie do meczu ("Pasy", a page of its own) approved and recorded in `NAVIGATION.md` section 15; Wyścig dropped, Konstelacja renamed Duety i kontry; the quick games moved to S17c (owner); merged |
| S17c | The quick games of Zagraj (WP-99) in the prototype | not started | Any time; nothing waits for it |
| S18 | Build WP-09f Statystyki and WP-10 Start, as approved; the one-page home leaves | **done 2027-01-01** | Statystyki's twenty pages, Rankingi, Przygotowanie do meczu and Start are real, each reviewed, fixed and merged; the one-page home is deleted; reports `spikes/WP-09f.md`, `WP-10.md`; question 50 for the owner |
| S18b | Design round 11 (WP-100) in the prototype: Moja drużyna and the team's sign-up form | not started | Any time before WP-17 and WP-44 |
| S19 | WP-11 speed budgets and a lighter bundle | after S18 | |
| S20 | The owner's review kit (end of stage 2, question 40) | after S19 | |

Stages 3 to 7 get their steps while stage 2 is under way (S20 may change them). S9 changed them as follows, and their prompts must carry it: stage 3's WP-13b has grown (the captains' score, the lineup check, placement by date, forfeits by hand, one match's format) and may split into a second branch; its reviewer list is in `ROADMAP.md` WP-13b; it moves WP-33b's placement and team rules into `features/results/domain`. WP-14 adds the league poll and four job types. WP-16 includes the bot-account test for ticketless games (needs a staging Steam account, stage 4). Stage 6 gains WP-67 (theme library and sharing) after WP-27 and WP-45. WP-68 (league import, The International first) is outside the target and can run after WP-13b and WP-34. S12d changed them too: WP-16 keeps only the players' fantasy points; Pick'em and the Fantasy game are new systems (WP-87, WP-88, stage 5, each with a design the owner approves first); WP-17 builds Moja drużyna in the frame and deletes `/newcaptain`; WP-38 puts the account, the notifications and the caster corner in the frame; WP-40 puts the card game in the frame. Every report and message to the owner names matches, teams and players as `CONVENTIONS.md` section 13 says.

**Design rounds still to plan, in this order (owner, 2026-12-31):** Moja drużyna with the team's sign-up form (before WP-17 and WP-44); Pick'em and Fantasy (WP-87, WP-88); the account, sign-in, notifications and the caster corner (before WP-38); the organizer's panel (WP-41). The first one is S18b; each round writes the next one's prompt. The quick games (S17c) fit anywhere.

Prompts of finished steps are in [PROMPTS-DONE.md](PROMPTS-DONE.md).

---

## Every step ends like this

Every prompt below says "End as in PROMPTS.md". That means, in this order:

1. Mark the step **done** in the step log above, with the date and a one-line result, and move its prompt to [PROMPTS-DONE.md](PROMPTS-DONE.md). If it could not finish, mark it "stopped" with what is left; the next session then uses "Continue a stopped step".
2. Update `STATUS.md`: replace "Next step" with the new state (move the paragraph it replaces to [STATUS-HISTORY.md](STATUS-HISTORY.md)), keep the work-package row to one line (its full notes go to `STATUS-HISTORY.md`), and add a log line at the top of the log in `STATUS-HISTORY.md`.
3. Update the prompts of the later steps with anything this step changed; add a prompt for any new step.
4. Commit with Conventional Commits and push `overhaul` and the step's `wp/*` branches without asking (owner, 2026-11-23; these pushes deploy nothing while previews are off). Never push any other branch. Delete a `wp/*` branch and its worktree once it is merged and pushed, without asking: nothing deploys from it and no code is lost. Anything that touches production or a deployed service still needs the owner's yes, with one Polish sentence explaining the step.
5. The last message to the owner: what was done; what the owner must do or decide, each item with full context (tournament, stage or round, the teams, the date, the score; never a bare id); the git state; and **"Next: paste step SN (name)"**. Refer to every file as a clickable markdown link relative to the `overhaul` worktree, for example [STATUS.md](docs/overhaul/STATUS.md). A file that exists only on another branch is linked in that branch's worktree, for example [WP-06.md](../wp-06-hosting-trial/docs/overhaul/spikes/WP-06.md).

Rules inside every step: implementation goes to `implementer` agents, and every branch gets an Opus `reviewer` agent before it is merged (`--no-ff` into `overhaul`). A package that `ROADMAP.md` marks "Fable review" gets an Opus reviewer whose prompt lists what to check. Agents commit in small steps; an agent stopped by the 5-hour limit is resumed with a message after the reset, not restarted. Do not end a turn to wait for an agent: wait in the foreground.

---

## Design first, then build (owner, 2026-12-21)

A page is designed in the prototype until the owner approves it, and only then built for real, so that no expensive work (server data, parity, the WP-08 recipe) is redone because the design moved. The prototype is cheap to change: it runs on made-up data.

- **A design round** (S14, S17) works only in `src/app/prototype/navigation`. Before pasting it, the owner writes "drop" (or "later") in the Owner column of `docs/overhaul/inventory/FEATURES.md` for every row of its pages they do not want; an empty row is kept. The round designs every kept row the prototype lacks, plus the new pieces the step names, and takes the owner's corrections round after round, as in S12p, until the owner writes "approved" for a page. Each approved page is recorded in `NAVIGATION.md` section 15, "Approved designs". A page not yet approved keeps the step "stopped".
- **A prototype is a throwaway** (owner, 2026-12-28): designs change many times, the owner will ask for around 10 versions of many features to choose from, and everything approved is built again for real. So design rounds do not write perfect code, unit tests or full test runs, and need no reviewer agent per branch: the page must open without errors and look right in a few screenshots. Typecheck stays, because one broken file stops the whole prototype.
- **A build step** (S15, S16, S18) builds exactly what section 15 approved. It makes no design decisions: anything the approved design does not settle becomes a question in `STATUS.md` with a recommendation, never an invention. The reviewer compares the real page with the approved prototype screen at the same sizes; a difference is a defect unless real data forces it, and then it is listed.
- The frame (S13) is built without a new round: the rail, the folder tabs, "Mgła" and the computer layout were settled in rounds 1 to 7. The phone's navigation is chosen from WP-89's prototypes in S14.

**Seeing the pages.** In PowerShell in the `overhaul` worktree: `$env:NEXT_PUBLIC_UPLOAD_BUCKETS='tournament-tracker-f35tb.firebasestorage.app'; npx tsx scripts/db/dev-local.ts --start`, then `http://localhost:3100/prototype/navigation` (the prototype) or `http://localhost:3100/<tournament>` (the real pages, for example `/wiosenna/schedule`). `npm run db:moment -- --tournament wiosenna --at matchday` makes a copy at that moment (`/wiosenna-matchday`; moments `registration`, `draw`, `stage`, `matchday`, `playoffs`, `finished` or a date; `--remove --all` removes the copies; `docs/DEV_SETUP.md`). Make copies before starting the server, or delete `.next/cache/fetch-cache` after. S13 left `/wiosenna-registration`, `/wiosenna-matchday`, `/wiosenna-finished`, `/pdl-s2-registration`, `/pdl-s2-matchday` and `/pdl-s2-at-20261105-2137` (PDL S2 has not finished in the data, so it has no `finished` moment).

---

## S17c The quick games of Zagraj (WP-99)

Any time; nothing waits for it.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md section 15, docs/overhaul/ROADMAP.md section WP-99 and src/app/prototype/navigation/_shared/README.md. You are running step S17c: the quick games of Zagraj in the navigation prototype. Nothing real is built; the prototype is a throwaway.
1. Play all thirteen games (/prototype/navigation/stats/games) in Firefox on every tournament, on a computer and a phone. Two of the three live ones, Kto to? and Wyżej czy niżej, are cut at 390 px on the real site: fix that whatever I choose. Tell me in plain words, for each, whether it is fun, clear and short, whether the tournament's data is enough for it, and which you would keep.
2. I choose. On a wp/99-* branch, polish the ones I keep in the language of the approved pages, several versions where a game has more than one good shape.
3. Take my corrections until I write "approved"; record each game in NAVIGATION.md section 15.
End as in PROMPTS.md.
```

---

## S18b Design round 11 (WP-100): Moja drużyna and the team's sign-up form

Any time before WP-17 and WP-44; S19 and S20 do not wait for it. Before pasting: write "drop" or "later" in the Owner column of `inventory/FEATURES.md`, "Moja drużyna and the account", rows 1 to 28 and 33 to 36, for what you do not want. The step may take several sittings.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all), docs/overhaul/ROADMAP.md sections WP-100, WP-17 and WP-44, docs/overhaul/ORGANIZER_UX.md sections 5.3 and 5.6, docs/overhaul/inventory/FEATURES.md ("Moja drużyna and the account", rows 1 to 28 and 33 to 36) and src/app/prototype/navigation/_shared/README.md. You are running step S18b: design round 11 (WP-100) in the navigation prototype, for Moja drużyna (a player's and a captain's view) and the team's sign-up form. Nothing real is built. The prototype is a throwaway: draw quickly, offer several versions behind the picker where a page has more than one good answer, no tests or reviewer agents.
1. Open Moja drużyna in the prototype and the live code's screens (src/components/team, register/page.tsx). Tell me in plain words what a captain and a player come there to do, in order of how often, which kept rows the prototype lacks, and what you propose for each; I choose the order before you draw.
2. On wp/100-* branches from overhaul, draw them in the language of the approved pages: the match that needs an answer first (a proposed time, a stand-in, the line-up, the score), the squad, and Dostępność, where each player marks when they can play and the captain sees the squad together (Start reminds of it once the tool exists). The sign-up form: every state (not open yet, open, full, closed, sent, waiting, rejected), the checks as you type, the MMR limit, the logo. Check 1920x1080, 2560x1440, 3440x1440 and 390 px, dark and light, in Firefox as well.
3. Show me each page before and after, and take my corrections in rounds until I write "approved" for a page.
4. Record each approved page in NAVIGATION.md section 15 as in S17. A page not approved keeps this step "stopped". Write the prompt of the next design round (Pick'em and Fantasy).
End as in PROMPTS.md.
```

---

## S19 WP-11: speed budgets and a lighter bundle

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md, docs/overhaul/NAVIGATION.md section 11 and docs/overhaul/ROADMAP.md section WP-11. You are running step S19: WP-11.
1. Implementer agent on branch wp/11-perf-budgets from overhaul.
2. Opus reviewer with this list besides the acceptance criteria: the budgets fail CI when exceeded (show it), including a budget for requests per cold page view (WP-06 measured 51; WP-08 measured 43 to the site on the teams page, 32 of them scripts; target about 30, COSTS.md) and one for a warm move between places in the frame (the new page's own requests only, prefetch included; WP-09f measured 385 kB prefetched from Przegląd, of which about 27 kB for each stats page is the same directory of names from the layout: send it once per visit); the first-load script of every page (Start 327 kB, Terminarz 312 kB, Statystyki 320 to 346 kB, Przygotowanie 372 and 383 kB); the font Oxanium Medium leaves the shell's preload list if no page uses it on its first screen; no page ships the Firebase data SDK; WP-08's Playwright flow 1 (npm run flow:shell) runs in CI on a production build with the seed; the made-up-slug 404s that Next 15.5 stores as pages are bounded (WP-08.md, "Not done": Next 16 cache components or a Vercel firewall rule on 404 bursts; decide and record); npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S20 The owner's review kit

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md (question 40), docs/overhaul/PROMPTS.md and docs/overhaul/NAVIGATION.md. You are running step S20: prepare my review of stage 2. Produce one page I can open: the staging link of every public place of Letnia, PDL, PDL S2 and Wiosenna in the chosen navigation, at the moments of WP-86 where staging has them; the live site's picture (SCREENS.md) and the new page side by side with every difference listed (compare-sites; an implementer builds it if it does not exist); per page, the rows of inventory/FEATURES.md built, dropped by me and left for later packages; the import report with counts per table and every unmapped field; load times on a phone profile next to today's site. Name every match and team with its tournament, stage and date. Then tell me how to go through it.
End as in PROMPTS.md.
```

---

## Continue a stopped step

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and docs/overhaul/PROMPTS.md. The step marked "stopped" in the step log did not finish. Check git log, the branches and worktrees it used and its agents' commits, then continue it from where it stopped, following its prompt.
End as in PROMPTS.md.
```

---

