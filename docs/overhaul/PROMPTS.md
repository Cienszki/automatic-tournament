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
| S12d | The owner's choice of navigation, folded into the plan | **next** | Rewrites WP-09b, WP-09c, WP-10 and the prompts S13 to S17 |
| S13 | WP-09b standings and playoffs | **on hold: do not paste** | Its prompt copies retired pages; S13 to S17 are rewritten when the owner has chosen a navigation |
| S14 | WP-09c content pages | **on hold: do not paste** | As S13 |
| S15 | WP-10 home page and deep links | after S13, S14 and S8 | |
| S16 | WP-11 speed budgets and a lighter bundle | after S15 | |
| S17 | The owner's review kit (end of stage 2, question 40) | after S16 | |

Stages 3 to 7 get their steps while stage 2 is under way (S17 may change them). S9 changed them as follows, and their prompts must carry it: stage 3's WP-13b has grown (the captains' score, the lineup check, placement by date, forfeits by hand, one match's format) and may split into a second branch; its reviewer list is in `ROADMAP.md` WP-13b; it moves WP-33b's placement and team rules into `features/results/domain`. WP-14 adds the league poll and four job types. WP-16 includes the bot-account test for ticketless games (needs a staging Steam account, stage 4). Stage 6 gains WP-67 (theme library and sharing) after WP-27 and WP-45. WP-68 (league import, The International first) is outside the target and can run after WP-13b and WP-34. Every report and message to the owner names matches, teams and players as `CONVENTIONS.md` section 13 says.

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

## S12p: polishing the chosen navigation prototype

After the owner's choice (2026-12-18) and WP-79, which removed every other version. The owner opens the prototype (in PowerShell, in the `overhaul` worktree: `$env:NEXT_PUBLIC_UPLOAD_BUCKETS='tournament-tracker-f35tb.firebasestorage.app'; npx tsx scripts/db/dev-local.ts --start`, then `http://localhost:3100/prototype/navigation`), writes the list of fixes under the prompt and pastes both. The session may take more than one sitting; if it stops, use "Continue a stopped step".

```text
Read docs/overhaul/STATUS.md "Next step", docs/overhaul/PROMPTS.md, docs/overhaul/prototypes/navigation/CLASSIC.md (my corrections in rounds 2 to 6 and the section "Decision") and src/app/prototype/navigation/_shared/README.md. You are running step S12p: polishing the navigation prototype I chose, at /prototype/navigation. It is v10 "Klasyka z boku", with the side navigation "Pojedyncza 2", the "Pasy" team selector on Drużyny, the "Plakat" layout on Terminarz, the "Typografia" match card on Start, and folder tabs on Tabela and Terminarz. It is a prototype for settling the design, not the real build, so change it in place and make no new variants unless I ask for them.
These rules stand:
- the organizer owns fonts, colours, logos, media and the description, so never pick a typeface;
- nothing goes in the navigation that is already on the page;
- the navigation has no background and no dividers;
- icons never move;
- the target screens are 1920×1080, 2560×1440, 3440×1440 and phones.
My fixes, most important first:
<the list of fixes>
For every fix:
- do it, with implementer agents on a wp/* branch for anything more than a few lines;
- check it on screenshots at 1920×1080 and on a phone, and use the picker the way I would, before telling me it is done;
- show me the before and after.
Ask me only where a fix is ambiguous, with your recommendation. One known open point to raise with me: in flow mode ("jedna pod drugą") on a computer, Drużyny has no team selector. When all are done, write the result into CLASSIC.md as "Round 7", so that S12d can describe it.
End as in PROMPTS.md.
```

---

## S12d: the owner's choice of navigation

After S12p. The choice is made (CLASSIC.md "Decision", polished in S12p, "Round 7"); "My choice" below names it. The owner opens the prototype (in PowerShell, in the `overhaul` worktree: `$env:NEXT_PUBLIC_UPLOAD_BUCKETS='tournament-tracker-f35tb.firebasestorage.app'; npx tsx scripts/db/dev-local.ts --start`, then `http://localhost:3100/prototype/navigation`), plays with them and writes down the choice: one design, or one with parts of others, and what to change.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/SCREENS.md, docs/overhaul/STATUS.md "Next step", docs/overhaul/PROMPTS.md, docs/overhaul/ROADMAP.md sections WP-09, WP-10, WP-69 and WP-71, docs/overhaul/inventory/FEATURES.md (what every live page does and whether the prototype has it, with my decisions at the top) and docs/overhaul/prototypes/navigation/CLASSIC.md (the classic navigation, built as prototype v9 Klasyka) with START-REVIEW.md (a review of its Start page: proposals, not decisions); CONCEPTS.md only where my choice names one of v1 to v8. You are running step S12d. I have played the navigation prototypes. My choice: prototype v10 "Klasyka z boku" as it stands after S12p, with side navigation "Pojedyncza 2", "Pasy" on Drużyny, "Plakat" on Terminarz, "Typografia" on Start and folder tabs (CLASSIC.md, "Decision" and "Round 7"); <anything else>.
1. Write the chosen navigation down as the design of the public site in docs/overhaul/NAVIGATION.md: what is always visible, every place and its address, how each moves, depth, the phone, keys, states, motion, and what the prototype got wrong that the real build must not copy. Ask me only what my choice leaves open, with your recommendation.
2. Rewrite ROADMAP.md WP-09b, WP-09c and WP-10 (and split them where it helps) so that they build the chosen navigation on server data, screen by screen, each package's acceptance listing its rows of inventory/FEATURES.md (I decide the rows of a page when it is built; the prototype gives the navigation and the look, never the scope; Pick'em and the Fantasy game are new systems, so they get their own packages instead; Start teases every page of the navigation), compared with the pictures in SCREENS.md and with the prototype; what the prototype's shared part (places, the season at a moment, the screens fitting their pane) can become in src/features; the old one-page home and its snap sections leave in the same packages.
3. Rewrite the prompts of S13 to S17 in PROMPTS.md to match, and take them off hold.
4. The prototype stays at /prototype/navigation as my reference while the real pages are built: no package deletes it (I decide that after the last real page; it must keep building and may be left out of the site map and search). Plan how the real pages are seen at every moment of a season on real database data: the seed's phases (`npm run db:seed -- --phase …`: registration, mid-season, playoffs, finished) plus what they lack, a match day with a match in progress; say whether the prototype's season-at-a-moment code (`_shared/season`) becomes a development tool for that. Carry WP-70's leftovers into the packages (docs/overhaul/spikes/WP-70.md, "Left for later"): the S12 views of /teams and /schedule go when the real screens replace them; /teams, /schedule and /prizes (only where prizes are on) go back into the site map once they show real screens; /newcaptain goes with the hand-over of the captain's role; every new page and API route gets its entry in scripts/tools/entries.mjs.
End as in PROMPTS.md.
```

---

## S13 WP-09b: standings and playoffs

**On hold, do not paste** (2026-12-03): this prompt and those of S14 to S17 are rewritten in S12d, after the owner has chosen a navigation.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-09 (part 09b). You are running step S13: WP-09b.
1. Implementer agent on branch wp/09b-standings-playoffs from overhaul. It reuses what WP-09a built (docs/overhaul/spikes/WP-09a-pages.md): the parity method (src/app/[tournamentSlug]/_parity: the old page's code ported and run on the captures, every difference with a cause a test proves), the match dialog of src/features/schedule (the bracket and the group tables open it instead of MatchDetailModal), src/ui (TeamLogo, PageAtmosphere), src/platform/format for dates, PLATFORM_PAGES with [parameter] segments (/divisions/[divisionId]). Read "For WP-34" there (multi-stage tournaments).
2. Opus reviewer (standing in for the Fable review) with this list besides the acceptance criteria: standings and brackets equal the published ones for every division, group and bracket, the parity rules checked by mutations (does a rule excuse too much?); nothing time-dependent is stored in the HTML; look compared at 390, 768, 1280 and 1920 px (a needless visible change is a defect); no font jump and preloads still exact (scripts/measure/filmstrip.ts); the ranking comes from WP-13a's computeStandings, not a second implementation; pages that move into src/app/[tournamentSlug] find the tournament only through WP-07's platform/tenancy (getTournamentBySlug, which refuses drafts), so a draft is never served publicly; any write goes through defineCommand; each moved page follows the recipe in docs/overhaul/spikes/WP-08.md ("What this means for WP-09 and WP-10"): git mv out of src/app/[tournamentSlug]/(legacy), added to PLATFORM_PAGES with a case in rules.test.ts, its folder in NEW_INSIDE_OLD in scripts/tools/new-code-paths.mjs, force-static with loadShell and setRequestLocale, no whole message catalogue; npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S14 WP-09c: content pages

Can run beside S13 (after S12), in its own worktree.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-09 (part 09c). You are running step S14: WP-09c.
1. Implementer agent on branch wp/09c-content from overhaul. It reuses what WP-09a built (docs/overhaul/spikes/WP-09a.md and WP-09a-pages.md): the parity method (src/app/[tournamentSlug]/_parity), src/ui (ResizedImage for news and prize images, only through src/ui/image-copies.ts, which allows our buckets), src/platform/format for dates; the rules text uses the theme's readable and rules fonts, which are not preloaded on every page: preload them on these pages the way the schedule preloads its bold file.
2. Opus reviewer with this list besides the acceptance criteria: rules, news, prizes and the static pages are complete in the first response and equal the old pages for all four tournaments (organizers' HTML sanitised as today or stricter); look compared at 390, 768, 1280 and 1920 px (a needless visible change is a defect); no font jump (scripts/measure/filmstrip.ts); pages that move into src/app/[tournamentSlug] find the tournament only through WP-07's platform/tenancy (getTournamentBySlug, which refuses drafts), so a draft is never served publicly; any write goes through defineCommand; each moved page follows the recipe in docs/overhaul/spikes/WP-08.md ("What this means for WP-09 and WP-10"): git mv out of src/app/[tournamentSlug]/(legacy), added to PLATFORM_PAGES with a case in rules.test.ts, its folder in NEW_INSIDE_OLD in scripts/tools/new-code-paths.mjs, force-static with loadShell and setRequestLocale, no whole message catalogue; npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S15 WP-10: home page and deep links

After S13, S14 and S8.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-10. You are running step S15: WP-10.
1. Implementer agent on branch wp/10-home-server-data from overhaul. From WP-09a: the home page's schedule uses getSchedule and buildSchedule of src/features/schedule and its match dialog (MatchDetailModal, getMatchPlayersData and src/components/schedule go); teamSectionHref (src/app/[tournamentSlug]/teams/team-address.ts) is the one place that decides where a team's or player's address leads; hero and theme images through src/ui/resized-image.tsx; the first screen keeps its fonts preloaded and no font jumps (scripts/measure/filmstrip.ts).
2. Opus reviewer (standing in for the Fable review) with this list besides the acceptance criteria: the home page keeps its design; the home page moves from (legacy)/page.tsx and the slug's root is added to PLATFORM_PAGES, with the forward rule checked for /<slug> and /<slug>.rsc (WP-08.md point 6), and it keeps WP-08's capped hero loading screen (HeroGate) without adding another; deep links open the right section with no redirect; the stats hub and the rankings page (RankingsView) read WP-15's cached read getCachedDataset (/api/v1/stats/dataset) and computeTournament and show the same numbers as the old pages; the old Firestore src/lib/stats-lab/build-dataset.ts and /api/stats/dataset lose their last users on the new platform; pages that move into src/app/[tournamentSlug] find the tournament only through WP-07's platform/tenancy (getTournamentBySlug, which refuses drafts), so a draft is never served publicly; any write goes through defineCommand; each moved page follows the recipe in docs/overhaul/spikes/WP-08.md ("What this means for WP-09 and WP-10"): git mv out of src/app/[tournamentSlug]/(legacy), added to PLATFORM_PAGES with a case in rules.test.ts, its folder in NEW_INSIDE_OLD in scripts/tools/new-code-paths.mjs, force-static with loadShell and setRequestLocale, no whole message catalogue; npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S16 WP-11: speed budgets and a lighter bundle

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-11. You are running step S16: WP-11.
1. Implementer agent on branch wp/11-perf-budgets from overhaul.
2. Opus reviewer with this list besides the acceptance criteria: the budgets fail CI when exceeded (show it), including a budget for requests per cold page view (WP-06 measured 51; WP-08 measured 43 to the site on the teams page, 32 of them scripts; target about 30, COSTS.md); no page ships the Firebase data SDK; WP-08's Playwright flow 1 (npm run flow:shell) runs in CI on a production build with the seed; the made-up-slug 404s that Next 15.5 stores as pages are bounded (WP-08.md, "Not done": Next 16 cache components or a Vercel firewall rule on 404 bursts; decide and record); npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S17 The owner's review kit

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md (question 40) and docs/overhaul/PROMPTS.md. You are running step S17: prepare my review of stage 2. Produce one page I can open: the staging link of every public page of Letnia, PDL, PDL S2 and Wiosenna; the old and the new page side by side with every difference listed (compare-sites; an implementer builds it if it does not exist); the import report with counts per table and every unmapped field; load times on a phone profile next to today's site. Name every match and team with its tournament, stage and date. Then tell me how to go through it.
End as in PROMPTS.md.
```

---

## Continue a stopped step

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and docs/overhaul/PROMPTS.md. The step marked "stopped" in the step log did not finish. Check git log, the branches and worktrees it used and its agents' commits, then continue it from where it stopped, following its prompt.
End as in PROMPTS.md.
```

---

