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
| S13 | WP-09b the frame, WP-86 season moments, WP-89 phone navigation prototypes | **in progress 2026-12-21** | Implementers started on `wp/09b-frame`, `wp/86-season-moments`, `wp/89-phone-prototypes` (worktrees `.claude/worktrees/wp-09b-frame`, `wp-86-season-moments`, `wp-89-phone-prototypes`) |
| S14 | Design round 8 (WP-90) in the prototype: Terminarz and the match sheet, Drużyny, Tabela, Regulamin and Nagrody; the phone navigation chosen | after S13 | |
| S15 | Build WP-09c Terminarz and the match sheet, and WP-09e Drużyny, as approved | after S14 | |
| S16 | Build WP-09d Tabela, WP-09g Regulamin, Nagrody, Prywatność, and WP-09h the phone's navigation, as approved | after S14 (can run before S15) | |
| S17 | Design round 9 (WP-91) in the prototype: Statystyki and Start | after S14 | |
| S18 | Build WP-09f Statystyki and WP-10 Start, as approved; the one-page home leaves | after S15, S16, S17 | |
| S19 | WP-11 speed budgets and a lighter bundle | after S18 | |
| S20 | The owner's review kit (end of stage 2, question 40) | after S19 | |

Stages 3 to 7 get their steps while stage 2 is under way (S20 may change them). S9 changed them as follows, and their prompts must carry it: stage 3's WP-13b has grown (the captains' score, the lineup check, placement by date, forfeits by hand, one match's format) and may split into a second branch; its reviewer list is in `ROADMAP.md` WP-13b; it moves WP-33b's placement and team rules into `features/results/domain`. WP-14 adds the league poll and four job types. WP-16 includes the bot-account test for ticketless games (needs a staging Steam account, stage 4). Stage 6 gains WP-67 (theme library and sharing) after WP-27 and WP-45. WP-68 (league import, The International first) is outside the target and can run after WP-13b and WP-34. S12d changed them too: WP-16 keeps only the players' fantasy points; Pick'em and the Fantasy game are new systems (WP-87, WP-88, stage 5, each with a design the owner approves first); WP-17 builds Moja drużyna in the frame and deletes `/newcaptain`; WP-38 puts the account, the notifications and the caster corner in the frame; WP-40 puts the card game in the frame. Every report and message to the owner names matches, teams and players as `CONVENTIONS.md` section 13 says.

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
- **A build step** (S15, S16, S18) builds exactly what section 15 approved. It makes no design decisions: anything the approved design does not settle becomes a question in `STATUS.md` with a recommendation, never an invention. The reviewer compares the real page with the approved prototype screen at the same sizes; a difference is a defect unless real data forces it, and then it is listed.
- The frame (S13) is built without a new round: the rail, the folder tabs, "Mgła" and the computer layout were settled in rounds 1 to 7. The phone's navigation is chosen from WP-89's prototypes in S14.

**Seeing the pages.** In PowerShell in the `overhaul` worktree: `$env:NEXT_PUBLIC_UPLOAD_BUCKETS='tournament-tracker-f35tb.firebasestorage.app'; npx tsx scripts/db/dev-local.ts --start`, then `http://localhost:3100/prototype/navigation` (the prototype) or `http://localhost:3100/<tournament>` (the real pages, for example `/wiosenna/schedule`). After WP-86, `npm run db:moment -- --tournament wiosenna --at matchday` makes a copy at that moment (`/wiosenna-matchday`); the session that ran the step says which copies it left.

---

## S13 WP-09b, WP-86 and WP-89: the frame, season moments, phone prototypes

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md, docs/overhaul/NAVIGATION.md and docs/overhaul/ROADMAP.md sections WP-09 (the part "Common to every part" and part 09b), WP-86 and WP-89. You are running step S13: WP-09b, the frame of the public site, WP-86, season moments on real data, and WP-89, prototypes of the phone's navigation.
1. Three implementer agents in parallel, each on its own branch and worktree from overhaul: wp/09b-frame, wp/86-season-moments and wp/89-phone-prototypes. Brief each fully: its ROADMAP section, NAVIGATION.md, the limits of BRIEF.md, the worktree path, the report you want. 09b ports the prototype's places, navigation model, rail, phone bars, folder tabs, search and motion into src/features/site (NAVIGATION.md section 11; never imports src/app/prototype), puts the frame in the route group (site), moves TournamentChrome into (legacy)/layout.tsx and S12's /teams and /schedule views into (site) unchanged; FEATURES.md "Start and the frame" rows 7, 9 to 20 and 24 with my marks; on the phone only the plain stand-in of ROADMAP 09b (no floating pill), since WP-09h builds the phone navigation I choose. 86 ports the prototype's season rules (_shared/season/cut.ts, world.ts, season.ts) into scripts/moments, adds the seed's missing phases and facts, and never writes to production. 89 adds four to six phone navigations made for fingers to the prototype (picker "Telefon", &phone=N), changing nothing else in it.
2. An Opus reviewer per branch with this list besides the acceptance criteria. 09b: every rail icon and the first folder tab at the same pixel on every page and tab at 1920×1080 and 3440×1440 and on a 390 px phone (measured); Mgła on a page move and its smaller version on a tab move, nothing else moving; no word for a place that is switched off or does not belong to the visitor (Pick'em, Fantasy, Gra karciana, Moja drużyna, Kącik castera, each tested); every old address of the one-page home redirects (tested); no request added to a warm move; the prototype still builds and nothing imports it; the WP-08 recipe, entries.mjs, npm run ratchet. 86: can it ever write to production or change a tournament it did not create (check this first); a match-day copy has exactly one live match with a game won; copies are removed cleanly; the four imported tournaments work at every moment. 89: every version used with touch emulation at 360 to 430 px; targets of at least 44 px; nothing over the content unless it is the version's stated idea; the computer frame of the prototype unchanged.
3. Fixes, merge all three with --no-ff, full checks, rebuild the local build (node scripts/tools/build-offline.mjs) and leave copies of Wiosenna and PDL S2 at the moments registration, matchday and finished. Show me the frame on the real pages at 1920×1080 and on a phone at those moments (contact sheets), a contact sheet of every phone version at 390 px on a match day, and the command to open them myself so that I can choose a phone navigation in S14.
End as in PROMPTS.md.
```

---

## S14 Design round 8 (WP-90): Terminarz, Drużyny, Tabela, Regulamin and Nagrody, and the phone

Before pasting: your marks in FEATURES.md "Terminarz and the match window", "Drużyny, a team and a player", "Tabela, groups, brackets, Swiss and LAN" and "Start and the frame" rows 25 to 29; play WP-89's phone versions (picker "Telefon" on /prototype/navigation, in a phone-sized window) and name your choice under the prompt. The step may take several sittings; if it stops, use "Continue a stopped step".

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md, docs/overhaul/inventory/FEATURES.md, docs/overhaul/prototypes/navigation/CLASSIC.md ("Round 7") and src/app/prototype/navigation/_shared/README.md. You are running step S14: design round 8 (WP-90) in the navigation prototype, for Terminarz and the match sheet, Drużyny with the team and the player, Tabela, and Regulamin, Nagrody and Prywatność. Nothing real is built in this step. My phone choice: <version and changes>.
1. Write my phone choice into NAVIGATION.md section 7. Then, per page, list the rows I kept that the prototype lacks or has only in part, and the new pieces: Wiosenna's match-day columns (NAVIGATION.md section 9), PDL S2's LAN bracket as on the live site (its picture in SCREENS.md, src/components/format-preview), every table and bracket fitting any organizer's theme.
2. Implementer agents on wp/90-* branches from overhaul (one per page group where they share no files) design them into the prototype, on its fixtures (add fixtures where a row needs them: casters on a match, a proposed new time, a deadline, a stand-in, smurfs, draft penalties). They follow the owner's rules and NAVIGATION.md, make no variants unless I ask, and check every page at 1920×1080, 3440×1440 and 390 px, dark and light, using the picker as I would. An Opus reviewer plays each branch before it is merged with --no-ff.
3. Show me each page before and after, with what each kept row became, and take my corrections in rounds until I write "approved" for a page.
4. Record each approved page in NAVIGATION.md section 15 "Approved designs": the prototype address and picker state, the date, each kept row and how it is shown, the screenshots' paths. A page not approved keeps this step "stopped".
End as in PROMPTS.md.
```

---

## S15 WP-09c and WP-09e: build Terminarz and the match sheet, and Drużyny

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all) and docs/overhaul/ROADMAP.md section WP-09 (the common part, parts 09c and 09e). You are running step S15: building WP-09c, Terminarz and the match sheet, and WP-09e, Drużyny. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention.
1. Two implementer agents in parallel, branches and worktrees wp/09c-schedule and wp/09e-teams from overhaul. Each gets its approved design, its kept rows of docs/overhaul/inventory/FEATURES.md, the parity method of WP-09a (docs/overhaul/spikes/WP-09a-pages.md), the WP-86 tool for every moment, the prototype's files named in NAVIGATION.md section 11 (ported, never imported) and the frame of WP-09b. 09c: steps named in English; the match sheet over the page it came from; a match's address as NAVIGATION.md section 14 (e); the one naming of playoff rounds in src/features/formats/domain, which 09d uses. 09e: teamSectionHref leads to /teams/<team>.
2. An Opus reviewer per branch with this list besides the acceptance criteria: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge both with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080 and on a phone, with Wiosenna's Terminarz on a match day among them, and the rows left for later packages.
End as in PROMPTS.md.
```

---

## S16 WP-09d, WP-09g and WP-09h: build Tabela, Regulamin, Nagrody, Prywatność, and the phone's navigation

Can run before S15 (it needs S13 and S14); if it does, 09d writes the one naming of playoff rounds.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (sections 7 and 15 above all) and docs/overhaul/ROADMAP.md section WP-09 (the common part, parts 09d, 09g and 09h). You are running step S16: building WP-09d, Tabela, WP-09g, Regulamin, Nagrody and Prywatność, and WP-09h, the phone's navigation. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention.
1. Three implementer agents in parallel, branches and worktrees wp/09d-tables, wp/09g-content and wp/09h-phone from overhaul, briefed as in S15. 09d: standings only through WP-13a's computeStandings; the Swiss chart, the LAN qualifier and the brackets ported from the prototype; the one naming of playoff rounds (use it if 09c wrote it, else write it); /groups, /divisions, /divisions/<id> and /playoffs redirect to the new addresses. 09g: the rules assistant on its live route; prizes only where on (prizesEnabled in ListedTournament for the site map); the rules' fonts preloaded on these pages only; organizers' HTML sanitised as today or stricter. 09h: the chosen phone navigation (NAVIGATION.md section 7) ported into src/features/site, replacing 09b's stand-in.
2. An Opus reviewer per branch. For 09d, standing in for the Fable review: every division, group, Swiss round and bracket equals the published one for the four tournaments; one ranking implementation; the parity rules checked by mutations (does a rule excuse too much?); the line of who goes on tested per format. For 09h: every place of every visitor reachable at 390 px with touch emulation, targets of at least 44 px. For all three: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge all three with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080 and on a phone (the phone navigation on every place, PDL S2's Swiss and LAN, Wiosenna's groups and bracket, PDL's divisions, the rules), and the rows left for later packages.
End as in PROMPTS.md.
```

---

## S17 Design round 9 (WP-91): Statystyki and Start

Before pasting: your marks in FEATURES.md "Statystyki and Gra karciana" (the Statystyki part), "Pick'em, Fantasy, Przygotowanie, Rankingi, the caster corner" rows 14 to 22, and "Start and the frame" rows 1 to 8. The step may take several sittings.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md, docs/overhaul/inventory/FEATURES.md, docs/overhaul/prototypes/navigation/START-REVIEW.md (proposals, not decisions), CLASSIC.md ("Round 7") and src/app/prototype/navigation/_shared/README.md. You are running step S17: design round 9 (WP-91) in the navigation prototype, for Statystyki (Przegląd, the pages, Rankingi, Przygotowanie do meczu) and Start. Nothing real is built in this step.
1. Per page, list the rows I kept that the prototype lacks or has only in part, and the new pieces: Przegląd without its Zagraj block, the room given to what matters more (propose what); Zagraj's tabs linking to Pick'em and Fantasy; on Start a teaser for every place of the rail (NAVIGATION.md section 6), one proposal per place.
2. Implementer agents on wp/91-* branches from overhaul design them into the prototype as in S14 (fixtures where needed, the owner's rules, no variants unless I ask, every page at 1920×1080, 3440×1440 and 390 px, dark and light). An Opus reviewer plays each branch before it is merged with --no-ff.
3. Show me each page before and after, and take my corrections in rounds until I write "approved" for a page.
4. Record each approved page in NAVIGATION.md section 15 as in S14. A page not approved keeps this step "stopped".
End as in PROMPTS.md.
```

---

## S18 WP-09f and WP-10: build Statystyki and Start; the one-page home leaves

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all) and docs/overhaul/ROADMAP.md sections WP-09 (the common part and part 09f) and WP-10. You are running step S18: building WP-09f, Statystyki, Rankingi and Przygotowanie do meczu, and WP-10, Start, with the one-page home leaving. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention.
1. Two implementer agents in parallel, branches and worktrees wp/09f-stats and wp/10-start from overhaul, briefed as in S15. 09f: every page on WP-15's getCachedDataset and computeTournament, the catalogue moved into src/features/stats, RankingsView on server data, each page's code loaded on first use and the next likely pages prefetched. 10: (legacy)/page.tsx moves into (site); the moment and countdowns computed in the browser; FullScreenHomePage, HomeNavigationContext, useSnapScroll, the dot navigation, Footer, HeroGate and what only they use are deleted; every ?view= address redirects on the server. The Start branch merges after the stats branch, since its teasers link to stats pages.
2. An Opus reviewer per branch. For 09f: the hub's season totals, every page and Rankingi equal the published numbers for the four tournaments (the WP-15 parity); src/lib/stats-lab/build-dataset.ts and /api/stats/dataset have no user left on the new platform; /stats and /rankings redirect. For 10, standing in for the Fable review: every old address of the one-page home of the four tournaments opens its place with no client redirect (tested); /<slug> and /<slug>.rsc in PLATFORM_PAGES with the forward rule checked (WP-08.md point 6); drafts and unknown slugs as WP-08; the prototype still builds. For both: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge both with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080, 3440×1440 and on a phone at every WP-86 moment, and the rows left for later packages.
End as in PROMPTS.md.
```

---

## S19 WP-11: speed budgets and a lighter bundle

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md, docs/overhaul/NAVIGATION.md section 11 and docs/overhaul/ROADMAP.md section WP-11. You are running step S19: WP-11.
1. Implementer agent on branch wp/11-perf-budgets from overhaul.
2. Opus reviewer with this list besides the acceptance criteria: the budgets fail CI when exceeded (show it), including a budget for requests per cold page view (WP-06 measured 51; WP-08 measured 43 to the site on the teams page, 32 of them scripts; target about 30, COSTS.md) and one for a warm move between places in the frame (the new page's own requests only, prefetch included); no page ships the Firebase data SDK; WP-08's Playwright flow 1 (npm run flow:shell) runs in CI on a production build with the seed; the made-up-slug 404s that Next 15.5 stores as pages are bounded (WP-08.md, "Not done": Next 16 cache components or a Vercel firewall rule on 404 bursts; decide and record); npm run ratchet passes.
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

