# Prompts of finished steps

The prompts of steps marked done in the step log of [PROMPTS.md](PROMPTS.md), kept as a record. They are not pasted again.

---

## S7 WP-06: the staging run and the hosting decision

Before pasting: restore the paused Supabase staging project (supabase.com, Dashboard, the staging project, "Restore project"; wait until it shows "Healthy"). Everything else on the owner's list of WP-06 steps 1 to 4 was done by the S8 session on 2026-11-23 or is no longer needed (see the S7 note in `STATUS.md`, "Next step").

**Done 2026-11-24 (kept as a record).** State after the first S7 session (2026-11-24): points 1 and 2 below are done (the "staging run" section of `WP-06.md` on `wp/06-hosting-trial` has the details), and step 8 of `WP-06.md` too. The session stopped because the preview is behind Vercel's login and the agent may not create the bypass secret. Once the owner has put `VERCEL_PROTECTION_BYPASS` in `.env.staging.local`, continue with "Continue a stopped step". Three rules learned: always deploy with `vercel deploy --environment preview` (the CLI made a plain `vercel deploy` a production deployment), always add `--env FIREBASE_SERVICE_ACCOUNT_BASE64=null --build-env FIREBASE_SERVICE_ACCOUNT_BASE64=null`, and export `VERCEL_PROTECTION_BYPASS` from the file for the measuring scripts. A new deployment has a new address (no stable alias for CLI deployments), so step 7's redeploy changes the address that Firebase must list.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and docs/overhaul/PROMPTS.md. You are running step S7: the staging half of WP-06. The local half is built and reviewed on branch wp/06-hosting-trial (worktree .claude/worktrees/wp-06-hosting-trial); its report is docs/overhaul/spikes/WP-06.md there. The S7 note in STATUS.md "Next step" says what the S8 session already set up.
1. Check that the staging database answers (read DATABASE_URL_SESSION from .env.staging.local into a variable; never print it). If it does not, tell me exactly what to do in the Supabase dashboard and stop.
2. Finish steps 1 to 4 of WP-06.md yourself; my paste of this prompt is my yes to them, including the preview deploys of the Vercel project tournament-platform (never --prod, never the community-site project):
   - Migrations: the Staging migrations workflow cannot be started by hand (GitHub runs workflow_dispatch only for files on the default branch, master). Run the job's own command from the overhaul worktree: DATABASE_URL from DATABASE_URL_SESSION, then npm run db:migrate -- --remote --expect staging. Then write the environment = "staging" row of app.platform_settings (DEV_SETUP.md, "Staging").
   - Import pdl-s2 into staging with --anonymize (WP-06.md step 2).
   - The Vercel Preview variables are set (PLATFORM_ROUTING, LEGACY_ORIGIN, LEGACY_SLUGS, PLATFORM_TRIAL_SECRET; DATABASE_URL was there). Check with vercel env ls preview.
   - The preview: no VERCEL_TOKEN in GitHub (the Vercel team PD2IH also holds the community site, so any token would reach production). Deploy the preview with the CLI that is already logged in on this machine, vercel deploy from the wp-06-hosting-trial worktree, after checking that no .env file, data-exports/ or .local/ is uploaded (.vercelignore). Check in the function logs that the region is fra1.
3. Run steps 5 to 9 of WP-06.md against the preview (an implementer agent may do the runs). Never print a secret. Step 6: do not add any domain to the production Firebase project; sign-in on the preview needs the preview's address as an authorized domain of the staging Firebase project, which only I can add: tell me the exact address and where to click, and continue with the other steps meanwhile. Step 7 needs a throwaway Vercel project: ask me once before creating it.
4. Fill in the acceptance table and write the recommendation (go, go with changes, or the fallback of ADR-03), each claim backed by a measured number.
5. Have an Opus reviewer check the numbers, the recommendation and that nothing in production was touched. Then merge the kept parts into overhaul with --no-ff and remove the trial code as step 10 says.
6. Once src/platform/cache is merged, have an implementer wrap WP-15's getDataset (src/features/stats/queries.ts) in cachedQuery exactly as the WP-15 row in STATUS.md says (name 'stats.dataset', tags stats, teams and matches, cacheNull false), with a test that invalidating the tag gives fresh numbers; the reviewer of step 5 checks it too. Until then nothing may send traffic to /api/v1/stats/dataset.
7. My first look: give me the preview's address of the PDL S2 teams page as a clickable link, and say what I should see there.
End as in PROMPTS.md.
```

---

## S8 WP-15: statistics from one compute

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-15. You are running step S8: WP-15, the stats feature.
1. Brief an implementer agent on branch wp/15-stats from overhaul. If WP-06's cache helpers (src/platform/cache) are not merged yet, build the pure compute and its tests first, and wire the cached queries once they are merged.
2. Then an Opus reviewer with this list besides the acceptance criteria: the fixtures' published stats-hub totals are reproduced exactly; there is one compute and no old calculator was ported; every read is tenant-scoped; nothing combined (tables, totals, averages, rankings) is stored or updated incrementally, everything comes from the one compute over all rows (ROADMAP WP-15, owner 2026-11-23); no file over 300 lines; the tests use fixtures and PGlite with no network.
3. Apply the fixes, merge with --no-ff into overhaul, run the full checks.
End as in PROMPTS.md.
```

---

## S9 The owner's answers to questions 41 to 43

Decisions 15 to 17 (2026-11-24) are recorded in `STATUS.md` too. All of 41 to 43 is answered and recorded in `STATUS.md` (42 and the last point of 43 on 2026-11-23). Paste the prompt as it is.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md (questions 41 to 43) and docs/overhaul/PROMPTS.md. You are running step S9: fold the answers recorded in questions 41, 42 and 43 into the design.
- Update ROADMAP.md (WP-13b, WP-14, WP-16, WP-17, WP-21, WP-44, WP-66 as needed; the bot-account test for ticketless games goes into WP-16; replay upload parsing goes to the backlog as "later"), ORGANIZER_UX.md (the decisions table: the captains' score flow, the lineup check, the organizer's manual forfeit, the "Napisz do organizatora" button; the match page: changing one match's format) and CONVENTIONS.md (how matches, teams and players are named in reports, findings and messages). Question 42: no visible match number; add the support lookup to WP-46 and write docs/support/queries.sql (read-only queries that find a match, team or player by team names, nickname, Steam id, Dota match id and date, each printing tournament, stage, teams, date and score), tested on PGlite with the fixtures.
- Record the data answers so the import applies them as owner corrections: a small data file and a test, through an implementer agent and an Opus reviewer, merged into overhaul. In the same package: the PDL S1 Steam-id answers of question 43 (the six Kotwica Gaming games on account 313683754 are Kildren's, as an unregistered stand-in, not Joxxi's); and the import places every game by date (a game listed on two matches belongs to the one on its date) and takes each game's teams from its players, not from its labels (question 43, "The bug behind most of these"). Also from WP-15: a bracket match's completion time comes from its mirror match in `matches` when `playoff_matches.result.completedAt` is a bulk rewrite (in Wiosenna all 11 bracket matches read 2026-07-25 17:46; `ub-r1-p1` really finished 2026-07-12 21:43); then update the expected differences in `src/features/stats/dataset.parity.db.test.ts`.
- Fold in the owner's decisions 15 to 17 of 2026-11-24 (STATUS.md, "Decisions that changed the plan"): (15) themes: revise ORGANIZER_UX.md section 6.3 and ROADMAP WP-27 and WP-45 so a theme is a complete, named set of values for every look setting, may bring its own fonts, button shapes, background images, table styles and decorations, can be saved by any user from their own settings and shared with other users, and rich themes are a premium plan feature; propose the starting list (sakura for Wiosenna, synthwave for Letnia, a name for the PDL and PDL S2 theme) and what still keeps every theme readable; add a work package for the theme library and sharing. (16) League import: a work package for importing a finished tournament from its Valve league id, the format it was played in and what the league's games tell (OpenDota lists professional leagues), with The International as the first target; say what it reuses from WP-33's import tool. (17) Other games: a short record in ARCHITECTURE.md next to ADR-17, no work now.
- Move each answered question to the decisions in STATUS.md. Where an answer leaves a gap, ask me in one message with your recommendation.
End as in PROMPTS.md.
```

---

## S10 WP-07: the platform kernel

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md, docs/overhaul/ROADMAP.md section WP-07 and the WP-06 result in docs/overhaul/spikes/WP-06.md. You are running step S10: WP-07.
1. Implementer agent on branch wp/07-platform-kernel from overhaul. The cache helpers keep the shape WP-06 settled. WP-07 also provides the commands that invalidate a tournament (with the rules in the WP-15 row of STATUS.md: a change of status, format or stages invalidates `tags.tournament(id)`) and an invalidation endpoint or command the measuring scripts (`scripts/measure/ttfb.ts`, `invalidation.ts`, `concurrency.ts`) can call again; `poolOptions` stays the only way to build the app's database client.
2. Opus reviewer with this list besides the acceptance criteria: the lint rules really fail a forbidden import (show a failing example); typed errors carry a code and parameters, never Polish text (decision 18, CONVENTIONS section 14); every command checks permission before it writes and writes its audit row in the same transaction; nothing reaches the database outside platform/db and scoped; every client of Supabase's transaction pooler uses `poolOptions` (`max_pipeline: 1`; WP-06 found that pipelined statements hang there until the function's time limit); the old site's behaviour is unchanged.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S11 WP-08: the server-rendered shell

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-08. You are running step S11: WP-08.
1. Implementer agent on branch wp/08-server-shell from overhaul.
2. Opus reviewer (standing in for the Fable review) with this list besides the acceptance criteria: no new code assumes Polish: text from messages, dates and numbers through the locale formatters, no fixed widths around text (decision 18, CONVENTIONS.md section 14); no page reads Firestore in the browser; the loading gate and the whole-collection read are gone, and moving between pages of a tournament and between tournaments shows no loading screen (the owner sees it on every move today, WP-06 step 11); an unknown slug answers 404 (WP-06 found it answers 200); the 44 kB of translations is no longer on every page; the root layout no longer preloads 16 font files on every page (WP-06 measured 51 CDN requests per cold view; COSTS.md); old tournaments still work through the forwarding; the shell finds the tournament only through WP-07's platform/tenancy (getTournamentBySlug, which refuses drafts) and a draft is never served publicly; any write goes through defineCommand; new pages under src/app/[tournamentSlug] are added to NEW_INSIDE_OLD in scripts/tools/ratchet.mjs (or the change removes more old code than it adds) and npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S12 WP-09a: teams and schedule

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-09 (part 09a). You are running step S12: WP-09a.
1. Implementer agent on branch wp/09a-teams-schedule from overhaul. First, finish what WP-08's loading screen used to hide (owner, 2026-12-01): the old gate also waited for the theme's fonts and the background image, and WP-08 preloads neither, so on a real network a cold view can show text in a fallback font that then jumps, and the background image popping in. In the tournament layout, preload exactly the fonts the theme uses (React's preload from react-dom, woff2 where the files allow) with fallback metrics so the swap does not move the layout, and preload the background image with high priority; prove it with a filmstrip of a cold view on a throttled phone profile (Playwright, 4x CPU, slow 4G), before and after, for pdl-s2 and wiosenna.
2. Opus reviewer with this list besides the acceptance criteria: a cold view on a throttled phone profile shows no font jump and no late background (filmstrips); teams and schedule equal the old pages for all four imported tournaments, field by field; the trial teams view (src/features/teams/components/TeamsView.tsx, served at src/app/[tournamentSlug]/teams since WP-08) is replaced by the old page's look (in git at ce108a7:src/app/[tournamentSlug]/teams/page.tsx with src/components/pdl/TeamCard.tsx, which then leaves the unreachable check's keep list), and the team and player pages ((legacy)/teams/[teamId] and the player page) move too; pages that move into src/app/[tournamentSlug] find the tournament only through WP-07's platform/tenancy (getTournamentBySlug, which refuses drafts), so a draft is never served publicly; any write goes through defineCommand; each moved page follows the recipe in docs/overhaul/spikes/WP-08.md ("What this means for WP-09 and WP-10"): git mv out of src/app/[tournamentSlug]/(legacy), added to PLATFORM_PAGES with a case in rules.test.ts, its folder in NEW_INSIDE_OLD in scripts/tools/new-code-paths.mjs, force-static with loadShell and setRequestLocale, no whole message catalogue; npm run ratchet passes.
3. Fixes, merge with --no-ff, full checks.
End as in PROMPTS.md.
```

---

## S12b WP-69: navigation prototypes

```text
Read docs/overhaul/BRIEF.md (all the owner's product rules), docs/overhaul/SCREENS.md (with its pictures, and the private ones in docs/overhaul/screens/private/ on this machine), docs/overhaul/STATUS.md "Next step", docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-69. You are running step S12b: prototypes of a new navigation for a tournament's public site. I am the owner; I will open them, play with them and choose one.

THE PROBLEM. Everything for players and fans is at /<tournament>: one scrolling page of full-screen snap sections with a top bar and dots on the right. We put it all on one page because loading was slow. It is fast now, so that reason is gone. I like how the screens look; I find the way you move between them clunky. Redesign the NAVIGATION from the ground up: what the first screen is, what is always visible, how you get from anywhere to anywhere, how deep pages open and close, what a phone does. The screens themselves (the crest wall, Terminarz, tables, bracket, stats pages) keep their look and only get new frames, entrances and exits, unless a design really needs a screen to change its shape; then say so.

WHAT I WANT. Eight designs that are VASTLY different from each other, every one complete enough to live in for ten minutes:
- three elegant and classic ones that would make a great product in five years' time too;
- five super creative ones that could only belong to a Dota 2 tournament site, and that are still quicker to use than today's page, not slower.
First write a concept board in docs/overhaul/prototypes/navigation/CONCEPTS.md: at least 16 ideas, each with a paragraph, a small sketch in text, and five answers: what is the first screen; what is always visible; how do I move; what does depth look like (team, player, match, stats page); what is the phone's own version. Throw away any two that share three or more answers, and everything that is "a top bar with other styling". Then pick the eight and build them. Seeds to push further or to beat, not a list to fill in: an edition front page that is different every day (the next match, last night's results, the record that fell); a persistent side rail with peeking panels; a command palette where you type a player, hero, team or round; the season as a timeline you scrub, where the whole site shows that moment; the Dota minimap as the map of the site (three lanes, bases, the river as today's matches); the HUD, with an ability bar and QWER keys; the client's own main menu; a broadcast, where screens are scenes with a ticker and lower thirds; one huge zoomable canvas from the league down to a player; the bracket or the table itself as the home from which everything opens; hero-pick screen with teams. Surprise me with ones that are not here.

REAL CONTENT. No lorem ipsum, no empty boxes. Use our four imported tournaments from the local database (PDL S2 dark, Wiosenna light with its background image, Letnia, PDL S1 as a league with divisions), with a tournament switch in the picker, so that I see each design on a dark and a light theme. Use the server code that exists: getTournamentShell, getTeamList, getSchedule with buildSchedule, getMatchDetail, computeTournament and getCachedDataset (standings, dataset, rankings). Use the live section components (src/components/teams-section, schedule/ScheduleSection, stats-hub, divisions/InlineDivisionView, pdl/DivisionTable, playoffs/MirroredPlayoffBracket, format-preview) fed with that data through small adapters that live in the prototype folder; where a component insists on reading Firestore, rebuild that screen in the prototype so that it looks like its picture in SCREENS.md. Never call Firestore or production from a prototype. If the imported data lacks something (an upcoming match, a live match, a news-free Start), make it from the real teams in a fixture that is clearly separate, very close to a real tournament. Do not put data from data-exports into git beyond what fixtures/ already holds.

EVERY DESIGN MUST HAVE A PLACE FOR (from SCREENS.md and my decisions of 2026-12-03):
- Start with the hero (video or image), description, register, Discord, social links, sponsors (Wiosenna has one);
- tables or groups with one group's detail, the bracket, the Swiss and LAN view; Terminarz; a match (window or page); the crest wall, a team, a player; Statystyki with all 23 inner pages and match preparation; the card game (leaves the frame while a game is on); Pick'em and Fantasy, each only when switched on;
- Regulamin (with the AI question field), Nagrody and Prywatność: no longer separate pages, they belong to the main site. Propose where;
- the account: sign-in, my profile, my team (Mecze, Skład, Dostępność) and, when registration is open and I have no team, registration. Registration is part of the account, not a page;
- the notification bell; the way to the admin panel (organizer) and the caster corner (caster; a separate page with its own frame); the way to another edition (PDL S1 from S2);
- NOT: news, FAQ, about, /newcaptain. They are gone.
States, in the picker: ?s=registration | season | matchday (a live match now) | playoffs | finished; ?u=guest | player | captain | caster | organizer; ?t=pdl-s2 | wiosenna | letnia | pdl. The navigation must react: on match day the live match is one action away from everywhere; before the season, registration is.

RULES FOR ALL EIGHT. Every screen, team, player, match and stats page has its own address; back, forward, refresh and a shared link work. No loading screen; a move shows something within 100 ms (the real data may be preloaded). Keyboard: everything reachable, Escape goes up a level, "?" lists the shortcuts if there are any. Reduced motion is respected. A first-time visitor understands it without a word of explanation (product rule: no explanatory text). Works at 390, 768, 1280, 1920 and 2560 px; the phone version is designed for a thumb, not shrunk. Content fits; no box inside a box; no generic "AI" controls; each organizer's theme colours, fonts and background carry the design (nothing hard-coded to PDL). Text in Polish through messages. Motion is part of the design: say what each movement means. For each design write in CONCEPTS.md how many actions it takes from Start to: the next match, my team, a player's page, the record for kills, the rules; and the same numbers for today's site.

HOW. Branch wp/69-navigation-prototypes from overhaul, worktree as usual. Routes src/app/prototype/navigation/[[...path]] with ?v=1..8 (the version picker collapsed in a corner; an index page at /prototype/navigation with one picture and one sentence per design). Shared data and adapters first (one implementer), then three Opus implementers in parallel, each taking designs that are least like each other and each in its own folder, so that they do not drift towards one look; give each the concept board, the pictures and the rules above. Then an Opus reviewer who plays every design in Edge at all five widths on both a dark and a light theme, in every state, checks every place in the list, deep links, keyboard, back button and the product rules, and says honestly which designs are too alike, which are slower than today, and what feels unfinished. Fix, and replace a design that is too alike. Look at the screenshots yourself before you finish: I judge with my eyes. Prototypes are allowed to be thrown away later, but not to be sloppy: animation at 60 frames per second on a normal laptop, no overflow, no console errors. Nothing here touches the live site or any existing page.

Finish by merging into overhaul (--no-ff, checks green). Your last message: the one command I run and the one address I open, a table of the eight (name, one sentence, whom it is best for, its weak point, actions-to-target numbers), your own ranking with reasons, and what each would cost to build for real. End as in PROMPTS.md.
```

---

## S12c WP-70: relics out

Done 2026-12-17.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/SCREENS.md, docs/overhaul/STATUS.md "Next step", docs/overhaul/PROMPTS.md and docs/overhaul/ROADMAP.md section WP-70. You are running step S12c: relics out.
1. Implementer agent on branch wp/70-relics from overhaul, exactly as WP-70 says: only what SCREENS.md 4.1 lists, plus news whole and the caster corner's versions 2 to 5 (decision 20); each group searched for in ROADMAP.md, ORGANIZER_UX.md, the bot, the community site and the captures before it goes; one commit per group; anything a planned package reads stays (4.2). Then the reachability check that starts from what people can reach, and the site map.
2. Opus reviewer with this list besides the acceptance criteria: for every deleted file, could anything planned, any organizer setting (also one no tournament has switched on yet, such as fantasy, pick'em, the LAN format) or a shared link need it; the main page, the admin panel, the account, the caster corner, the card game and registration still build and render; nothing of S12's queries, match dialog, fonts or background is lost; no live-site file or deploy setting is touched; the new check really fails on a page without a reason and on an API route without a caller.
3. Fixes, merge with --no-ff, full checks. The last message lists what went (in plain words, per group) and what stayed and why.
End as in PROMPTS.md.
```

---

## S12p: polishing the chosen navigation prototype

**Done 2026-12-21 (kept as a record).** WP-80 to WP-85 merged; CLASSIC.md "Round 7".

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

**Done 2026-12-21 (kept as a record).** `NAVIGATION.md` written; ROADMAP WP-09b to 09g, WP-10, WP-86, WP-87, WP-88; prompts S13 to S19.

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

## S13 WP-09b, WP-86 and WP-89: the frame, season moments, phone prototypes

**Done 2026-12-22 (kept as a record).** WP-09b, WP-86 and WP-89 merged after Opus reviews; copies of Wiosenna and PDL S2 left in the local database; contact sheets `screens/s13-frame-1920.png`, `s13-frame-phone.png`, `wp89-phone-matchday.png`.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md, docs/overhaul/NAVIGATION.md and docs/overhaul/ROADMAP.md sections WP-09 (the part "Common to every part" and part 09b), WP-86 and WP-89. You are running step S13: WP-09b, the frame of the public site, WP-86, season moments on real data, and WP-89, prototypes of the phone's navigation.
1. Three implementer agents in parallel, each on its own branch and worktree from overhaul: wp/09b-frame, wp/86-season-moments and wp/89-phone-prototypes. Brief each fully: its ROADMAP section, NAVIGATION.md, the limits of BRIEF.md, the worktree path, the report you want. 09b ports the prototype's places, navigation model, rail, phone bars, folder tabs, search and motion into src/features/site (NAVIGATION.md section 11; never imports src/app/prototype), puts the frame in the route group (site), moves TournamentChrome into (legacy)/layout.tsx and S12's /teams and /schedule views into (site) unchanged; FEATURES.md "Start and the frame" rows 7, 9 to 20 and 24 with my marks; on the phone only the plain stand-in of ROADMAP 09b (no floating pill), since WP-09h builds the phone navigation I choose. 86 ports the prototype's season rules (_shared/season/cut.ts, world.ts, season.ts) into scripts/moments, adds the seed's missing phases and facts, and never writes to production. 89 adds four to six phone navigations made for fingers to the prototype (picker "Telefon", &phone=N), changing nothing else in it.
2. An Opus reviewer per branch with this list besides the acceptance criteria. 09b: every rail icon and the first folder tab at the same pixel on every page and tab at 1920×1080 and 3440×1440 and on a 390 px phone (measured); Mgła on a page move and its smaller version on a tab move, nothing else moving; no word for a place that is switched off or does not belong to the visitor (Pick'em, Fantasy, Gra karciana, Moja drużyna, Kącik castera, each tested); every old address of the one-page home redirects (tested); no request added to a warm move; the prototype still builds and nothing imports it; the WP-08 recipe, entries.mjs, npm run ratchet. 86: can it ever write to production or change a tournament it did not create (check this first); a match-day copy has exactly one live match with a game won; copies are removed cleanly; the four imported tournaments work at every moment. 89: every version used with touch emulation at 360 to 430 px; targets of at least 44 px; nothing over the content unless it is the version's stated idea; the computer frame of the prototype unchanged.
3. Fixes, merge all three with --no-ff, full checks, rebuild the local build (node scripts/tools/build-offline.mjs) and leave copies of Wiosenna and PDL S2 at the moments registration, matchday and finished. Show me the frame on the real pages at 1920×1080 and on a phone at those moments (contact sheets), a contact sheet of every phone version at 390 px on a match day, and the command to open them myself so that I can choose a phone navigation in S14.
End as in PROMPTS.md.
```

---

## Earlier prompts (sessions S0 to S5, done; kept for reference)

### S0 Groundwork (Opus)

```text
Read docs/overhaul/BRIEF.md and docs/overhaul/STATUS.md. You are running session S0.

You are the owner and long-term maintainer of this codebase, and its design is up to you.

S0 has two parts. Part A makes the codebase safe to change. Part B writes short inventories, so that the Fable sessions can make decisions without reading 156k lines of code. Fable is expensive, so the inventories must be accurate, compact and backed by file references. Use explorer agents for the reading. Commit after each step and keep STATUS.md current.

Part A: safety net
1. Make the test suite pass. reserved-slugs.test.ts fails because public/card-lab is not reserved; fix the cause. The Swiss "no-consecutive-rematch" test failed once under CPU load and passed alone. Find out why, and make it fast and deterministic.
2. Add .github/workflows/ci.yml for pushes and pull requests to overhaul and feature/multi-tournament-platform: npm ci, typecheck, lint, test, build. Use placeholder NEXT_PUBLIC_* values; next.config.mjs fails the build without them on purpose.
3. Delete src/app/api/admin/**. Before you delete it, search the client code, scripts/, bot-worker/ and the other two repos for callers, and report any you find. Keep the 410 rule in src/middleware.ts. Then delete the src/lib modules that nothing imports any more; confirm each one with tsc. Delete the tracked one-off scripts in the repo root that nothing refers to. Do not delete anything in _archive/, docs/ or scripts/. List any you think are dead in inventory/CODE_HEALTH.md.

Part B: inventories in docs/overhaul/inventory/
Each file states the facts first and ends with a short "Problems seen" list. Do not propose redesigns. That is the Fable sessions' job.
- PAGES.md: every route under src/app. For each one: server or client component, where its data comes from (browser Firestore, API route, server, the cached dataset), First Load JS from the build output, and measured load times. To measure, run a production build in this worktree, start it with `next start -p 3100`, and use puppeteer-core or Lighthouse with the installed Edge. For the wiosenna and pdl-s2 tournaments, record TTFB, LCP, the time until the loading screen is gone, and the number of Firestore requests, cold and warm. Explain why the home page is fast and the subpages are slow, with evidence.
- ADMIN.md: every admin tab, section and control. What it does, which API routes and Firestore paths it writes, which tournament formats need it, when it last changed (git log), and whether it looks deprecated, duplicated or unknown. Group the controls by the organizer's job (set up the tournament, manage teams, schedule, run matches, fix results, and so on), not by tab.
- DATA.md: every Firestore collection in use. Global or per tournament, who writes it, who reads it, its size per tournament, indexes, and security rules. Include the legacy top-level collections and what still reads them.
- SCALE.md: everything whose cost or time grows with the number of tournaments, teams or users. Crons and periodic jobs that loop over all tournaments, global queries, per-request fan-out, the lobby bot's Steam account pool, the Gemini assistant, Storage, and Cloud Run cold starts. Estimate the cost per tournament per month where you can.
- PRODUCT.md: the selling points from the brief (automatic lobbies, automatic results, the creator wizard, customization, custom domains, viewer features). For each one: what exists, what works end to end, what is partial or manual, and what is missing. Cover all three repos.
- TESTS.md: what is tested today, at which level, and what the most important untested paths are.
- CARDS.md: the current card game in one page. The rules, the economy (packs, shards, finds), PvP, the tutorial, and the tester feedback recorded so far. The decision log in the memory note card-game-design.md is the main source; check it against the code.
- CODE_HEALTH.md: the largest files, duplicated logic (stats and fantasy scoring above all), dead code, `any` hotspots, mixed patterns for the same job, and the conventions the code actually follows.

When S0 is done, set "Next step" in STATUS.md to S1, and push the overhaul branch so that CI runs. Finish with the report described in the brief: what was done, every deleted file group, the test and CI results, and the problems that most surprised you.
```

---

### S1 Architecture, scale, code health and testing (Fable)

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and every file in docs/overhaul/inventory/. You are running session S1, which covers the owner's concerns 1, 4, 5, 6 (the technical part) and 7.

You are the owner and long-term maintainer of this codebase, and its design is up to you.

Your quota is limited. Spend it on judgment. Use explorer agents to check claims and fill gaps in the inventories, and implementer agents for spikes and measurements. Before you rely on a claim, verify it.

Decide how this product should be built to serve thousands of tournaments at once, to feel fast on every page, and to be readable and testable. Then plan how to get there from here without breaking the leagues that are running. Write, committing as you finish each section:

1. ARCHITECTURE.md
   - The current architecture in one page, and the bad decisions it contains, each with evidence and its cost today.
   - The target architecture. Cover at least: why subpages are slow and how every page becomes as fast as the home page (keep the home page's design); the multi-tenant data model and isolation between tournaments; organizer accounts, roles and permissions; per-tenant theming and custom domains, given that the community site on Vercel owns dota2inhouse.pl; background jobs, crons and the lobby bot at scale; the stats and fantasy pipeline as one module; caching; costs per tournament; observability and error monitoring; how the website and the bot talk to each other; and the module boundaries in the code.
   - Each decision as a short ADR: the context, the options you considered, the choice, why, and what it costs.
2. CONVENTIONS.md: how the code should be written from now on, so that humans and AI agents can read it. File size, module boundaries, naming, data access, error handling, comments, tests. Short, with examples from this repo.
3. TEST_STRATEGY.md: the test levels (pure logic, Firestore rules on the emulator, API integration, contracts between the website and the bot, end-to-end flows, load tests, visual checks), what each one covers, the tools, the environments (a staging Firebase project is needed; say exactly what the owner must create), coverage goals, and the order to build them in.
4. ROADMAP.md: work packages that an Opus implementer can execute from the description alone, without your context. Each WP has: the goal, the files and areas involved, the design to follow (link to the ADR), acceptance criteria, the tests that prove it, risks and the rollback plan, dependencies, and a size. Order them so that the riskiest unknowns are tested early and the leagues keep running. Mark which WPs need a Fable review and which an Opus reviewer can handle. Add each WP to the table in STATUS.md.

Where the owner must decide something, add it to "Questions for the owner" with your recommendation. Finish with the report described in the brief.
```

Effort: `high`. If the quota allows, `xhigh` gives the most benefit in this session.

---

### S2 Organizer experience (Fable)

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/ARCHITECTURE.md, docs/overhaul/inventory/ADMIN.md and docs/overhaul/inventory/PRODUCT.md. You are running session S2, which covers the owner's concern 2 and the organizer-facing part of concern 6.

The owner does not know how to design this and is counting on you. The test: a new organizer who has never seen the site creates a tournament and runs it to the final without help, and wants to keep using it. Today, only the owner can use the admin panel.

1. Write ORGANIZER_UX.md:
   - Who uses it: a new organizer, an experienced one, co-admins, captains and casters where they touch admin, and the owner as platform super admin. What each one is trying to do, and how often.
   - The organizer's whole journey: sign up, the creator wizard, customizing the look and domain, inviting teams, running the season, fixing problems, and the end of the season. Mark where automation should remove a step altogether. Automation is the main selling point, so the best admin screen is often one the organizer never needs.
   - The new information architecture. Map every control in ADMIN.md to keep, merge, automate, move to super admin, or drop, with a reason.
   - Specs for the key screens: what they show and why, the states (empty, normal, problem), and how errors and automatic actions are explained through the design, following the owner's product rules in the brief.
   - Customization: what an organizer can change, how they preview it, and the limits that keep every tournament looking good.
   - Other places on the site with the same problems, at a lower priority.
2. Have implementer agents build clickable prototypes of the 3–4 most important screens, in 2–3 versions each, behind the `?v=N` version picker. Use mock data, and no writes to production. Look at screenshots of each version yourself, fix what is weak, and write down the version you recommend and why, so the owner can choose.
3. Add work packages for the new organizer experience to ROADMAP.md and STATUS.md, in the same format as S1.

Finish with the report described in the brief.
```

---

### S3 Card game (Fable)

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and docs/overhaul/inventory/CARDS.md. The rules engine is in src/lib/card-lab/ (outposts.ts, outposts-ai.ts, pvp.ts), and the UI is in src/components/card-lab/. You are running session S3, which covers the owner's concern 3.

The owner is not a game designer and is counting on you. The game must become a proper game with real depth. A new player must still be able to start playing within a minute, without reading rules, and must have a reason to come back. The cards come from the real tournament's players and series. That is our unique asset, so use it.

1. Diagnose before you propose: why the game feels shallow, why new players are confused, and why they see no reason to play. Use the code, the recorded tester feedback, and simulations. Implementer agents can run the existing simulation harness for you.
2. Write GAME_DESIGN.md:
   - The design goals and the player types you design for.
   - 2–3 directions for the core game, from small changes to the current game up to a new core, each with its trade-offs. Recommend one.
   - For the recommended direction: the full rules, where the depth comes from (decisions per turn, deck building, reading the opponent), the onboarding (a first match that teaches by playing), the reasons to play (links to the real tournament, collection, ranking, social play, rewards), and the economy.
   - Balance targets and the simulations that prove them, with results. Have implementers prototype the rules in the pure engine and simulate them before you settle anything.
   - The owner's earlier decisions are recorded in CARDS.md. Keep each one, or argue plainly for changing it.
3. Add work packages for the game to ROADMAP.md and STATUS.md, in the same format as S1.

Finish with the report described in the brief.
```

---

### S4 Business and marketing (Opus, or Fable if quota is left)

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/inventory/PRODUCT.md and docs/overhaul/ORGANIZER_UX.md. You are running session S4, which covers the business part of concern 6. Write the results to docs/business/.

1. Research the market on the web: tournament platforms that Dota 2 and other esports organizers use, what they automate, what they charge, and their weak points. Check every claim about a competitor against a current source, and list the sources. Check especially whether any competitor reports Dota 2 results automatically, because the owner believes no one does.
2. POSITIONING.md: who the customers are (community leagues, streamers, schools and universities, LAN organizers, companies, game publishers), the problem each one has, why we win, and where we do not.
3. BUSINESS_PLAN.md: business models and pricing options with a recommendation, our costs per tournament (from inventory/SCALE.md), break-even, the risks (Valve's rules for bots and the API, platform dependencies), and the milestones.
4. GO_TO_MARKET.md: the first 10 customers and how to win them, channels, partnerships, and what to measure.
5. Material for customers, in Polish and English: landing page copy, a one-page product sheet, and the content of a pitch deck, slide by slide. Claim only what PRODUCT.md shows works today, and mark the claims that depend on roadmap work.

Finish with the report described in the brief.
```

---

### S5+ Implementation (Fable or Opus as orchestrator)

Run this as many times as needed. Opus can orchestrate. Fable is worth it for the WPs that ROADMAP.md marks as needing a Fable review.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md and docs/overhaul/ROADMAP.md. You are orchestrating the implementation of the roadmap.

1. Merge feature/multi-tournament-platform into overhaul, and resolve any conflicts.
2. Take the next work packages in roadmap order whose dependencies are merged. Brief an implementer agent for each one, with the WP text, the branch, the worktree and the acceptance criteria. Run WPs in parallel only when they do not touch the same files.
3. When an implementer finishes, have a reviewer agent check the branch. Fix or rework until the verdict is merge, then merge with --no-ff into overhaul, run the full test suite, and update STATUS.md.
4. Continue with the next WPs until the roadmap is done, or until a WP needs an answer from the owner. Then go on with WPs that do not depend on that answer.

Finish with the report described in the brief: the WPs merged, the behaviour changes, open questions, and the next WPs.
```

---

### Continue on Opus

Use this when a Fable session stopped because of the quota, or when any session stopped before it finished.

```text
Read docs/overhaul/BRIEF.md and docs/overhaul/STATUS.md. The previous session stopped before it finished. Check `git log` and the files it wrote, then continue from "Next step" in STATUS.md, following that session's prompt in docs/overhaul/PROMPTS.md. Mark any section you write in a document that was assigned to Fable "(drafted by Opus)".
```

---

## S14 Design round 8 (WP-90): Terminarz, Drużyny, Tabela, Regulamin and Nagrody

Before pasting: nothing is needed. The session first shows you, page by page, the features the live site has today (from [FEATURES.md](inventory/FEATURES.md), one row per feature) and asks which ones you do not want on the new site; you answer in the chat. If you prefer, you can mark them in that file beforehand: write "drop" (or "later") in a row's last column, "Owner"; an empty cell means keep. The step may take several sittings; if it stops, paste "Continue a stopped step".

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md, docs/overhaul/inventory/FEATURES.md, docs/overhaul/prototypes/navigation/CLASSIC.md ("Round 7") and src/app/prototype/navigation/_shared/README.md. You are running step S14: design round 8 (WP-90) in the navigation prototype, for Terminarz and the match sheet, Drużyny with the team and the player, Tabela, and Regulamin, Nagrody and Prywatność. Nothing real is built in this step. The phone navigation is already chosen (NAVIGATION.md section 7).
1. First, per page (FEATURES.md "Terminarz and the match window", "Drużyny, a team and a player", "Tabela, groups, brackets, Swiss and LAN", and "Start and the frame" rows 25 to 29), show me in a short plain list the rows I have not marked, each in a few words with what it does for a visitor, and ask which to drop or leave for later; write my answers into the Owner column and commit. Then, per page, list the rows I kept that the prototype lacks or has only in part, and the new pieces: Wiosenna's match-day columns (NAVIGATION.md section 9), PDL S2's LAN bracket as on the live site (its picture in SCREENS.md, src/components/format-preview), every table and bracket fitting any organizer's theme.
2. Implementer agents on wp/90-* branches from overhaul (one per page group where they share no files) design them into the prototype, on its fixtures (add fixtures where a row needs them: casters on a match, a proposed new time, a deadline, a stand-in, smurfs, draft penalties). They follow the owner's rules and NAVIGATION.md, make no variants unless I ask, and check every page at 1920×1080, 3440×1440 and 390 px, dark and light, using the picker as I would. An Opus reviewer plays each branch before it is merged with --no-ff.
3. Show me each page before and after, with what each kept row became, and take my corrections in rounds until I write "approved" for a page.
4. Record each approved page in NAVIGATION.md section 15 "Approved designs": the prototype address and picker state, the date, each kept row and how it is shown, the screenshots' paths. A page not approved keeps this step "stopped".
End as in PROMPTS.md.
```

---

## S15 WP-09c and WP-09e: build Terminarz and the match sheet, and Drużyny

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all) and docs/overhaul/ROADMAP.md section WP-09 (the common part, parts 09c and 09e). You are running step S15: building WP-09c, Terminarz and the match sheet, and WP-09e, Drużyny. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention.
1. Two implementer agents in parallel, branches and worktrees wp/09c-schedule and wp/09e-teams from overhaul. Each gets its approved design, its kept rows of docs/overhaul/inventory/FEATURES.md, the parity method of WP-09a (docs/overhaul/spikes/WP-09a-pages.md), the WP-86 tool for every moment, the prototype's files named in NAVIGATION.md section 11 (ported, never imported) and the frame of WP-09b (docs/overhaul/spikes/WP-09b.md: a section's layout puts FolderTabs in PageColumn, and flow 1 pins the first tab at 173.4, 16.1 at 1920×1080 (165.9 until WP-09c took away the scrollbar's kept room), so switch that test from its fixture to the real tabs; the match routes @sheet/(.)matches/[matchId] and matches/[matchId] and the player route teams/[teamId]/players/[playerId] exist and redirect until filled; src/features/site/domain/redirects.ts lists the places built). WP-86 has no row for a game in progress (a match day's live match shows its finished games only); PDL has no playoffs and PDL S2 no playoffs or end in the data. 09c: steps named in English; the match sheet over the page it came from; a match's address as NAVIGATION.md section 14 (e); the one naming of playoff rounds in src/features/formats/domain, which 09d uses. 09e: teamSectionHref leads to /teams/<team>.
2. An Opus reviewer per branch with this list besides the acceptance criteria: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge both with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080 and on a phone, with Wiosenna's Terminarz on a match day among them, and the rows left for later packages.
End as in PROMPTS.md.
```

---

## S16 WP-09d, WP-09g and WP-09h: build Tabela, Regulamin, Nagrody, Prywatność, and the phone's navigation

Can run before S15 (it needs S13 and S14); if it does, 09d writes the one naming of playoff rounds.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (sections 7 and 15 above all) and docs/overhaul/ROADMAP.md section WP-09 (the common part, parts 09d, 09g and 09h). You are running step S16: building WP-09d, Tabela, WP-09g, Regulamin, Nagrody and Prywatność, and WP-09h, the phone's navigation. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention.
1. Three implementer agents in parallel, branches and worktrees wp/09d-tables, wp/09g-content and wp/09h-phone from overhaul, briefed as in S15. 09d: standings only through WP-13a's computeStandings; the Swiss chart, the LAN qualifier and the brackets ported from the prototype; the one naming of playoff rounds (use it if 09c wrote it, else write it); /groups, /divisions, /divisions/<id> and /playoffs redirect to the new addresses. 09g: the rules assistant on its live route; Nagrody as "Wyścig" on structured prizes (prototypes/navigation/PRIZES.md, "The decision"), only where on (prizesEnabled in ListedTournament for the site map); the rules' fonts preloaded on these pages only; organizers' HTML sanitised as today or stricter. 09h: the chosen phone navigation (NAVIGATION.md section 7: "Arkusz", &phone=2) built in src/features/site in the stead of 09b's stand-in: the live match from 09c's live endpoint, the match as a bottom sheet dragged down to close, a sideways swipe between teams, Back closing an open sheet first.
2. An Opus reviewer per branch. For 09d, standing in for the Fable review: every division, group, Swiss round and bracket equals the published one for the four tournaments; one ranking implementation; the parity rules checked by mutations (does a rule excuse too much?); the line of who goes on tested per format. For 09h: every place of every visitor reachable at 390 px with touch emulation, targets of at least 44 px. For all three: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge all three with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080 and on a phone (the phone navigation on every place, PDL S2's Swiss and LAN, Wiosenna's groups and bracket, PDL's divisions, the rules), and the rows left for later packages.
End as in PROMPTS.md.
```

---

## S17 Design round 9 (WP-91): Statystyki and Start

Before pasting: your marks in FEATURES.md "Statystyki and Gra karciana" (the Statystyki part), "Pick'em, Fantasy, Przygotowanie, Rankingi, the caster corner" rows 14 to 22, and "Start and the frame" rows 1 to 8. The step may take several sittings.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md, docs/overhaul/inventory/FEATURES.md, docs/overhaul/prototypes/navigation/START-REVIEW.md (proposals, not decisions), CLASSIC.md ("Round 7") and src/app/prototype/navigation/_shared/README.md. You are running step S17: design round 9 (WP-91) in the navigation prototype, for Statystyki (Przegląd, the pages, Rankingi, Przygotowanie do meczu) and Start. Nothing real is built in this step. As S14 went (owner, 2026-12-28): the prototype is a throwaway, so draw quickly, offer several versions behind the picker where a page has more than one good answer, and use no tests or reviewer agents; where this prompt says otherwise, this sentence wins.
1. Per page, list the rows I kept that the prototype lacks or has only in part, and the new pieces: Przegląd without its Zagraj block, the room given to what matters more (propose what); Zagraj's tabs linking to Pick'em and Fantasy; on Start a teaser for every place of the rail (NAVIGATION.md section 6), one proposal per place.
2. Implementer agents on wp/91-* branches from overhaul design them into the prototype as in S14 (fixtures where needed, the owner's rules, no variants unless I ask, every page at 1920×1080, 3440×1440 and 390 px, dark and light). An Opus reviewer plays each branch before it is merged with --no-ff.
3. Show me each page before and after, and take my corrections in rounds until I write "approved" for a page.
Also draw Start with the prizes as a part of it, for a tournament with only one or two of them (owner, 2026-12-30: "a great idea, let's not forget about this"); then the owner says whether Nagrody stays a page there.
4. Record each approved page in NAVIGATION.md section 15 as in S14. A page not approved keeps this step "stopped".
End as in PROMPTS.md.
```

---

## S17b Design round 10 (WP-98): the other stats pages, Rankingi and Przygotowanie do meczu

The step may take several sittings; each sitting takes a few pages. WP-10 (Start) can be built before it, since Start is approved.

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all, with Start and Przegląd as approved in S17), docs/overhaul/inventory/FEATURES.md and src/app/prototype/navigation/_shared/README.md. You are running step S17b: design round 10 (WP-98) in the navigation prototype, for the stats pages behind Przegląd, Rankingi and Przygotowanie do meczu. Nothing real is built. The prototype is a throwaway: draw quickly, offer several versions behind the picker where a page has more than one good answer, no tests or reviewer agents.
1. Open every stats page in the prototype and on the live site, in Firefox, dark and light. List the pages and say in plain words what is wrong with each and what you propose; I choose the order before you draw.
2. On wp/98-* branches from overhaul, redraw them a few at a time in Przegląd's language: whole heroes never cut by a rectangle, no box in a box, names that shrink and never break, no needless empty space. Check 1920×1080, 2560×1440, 3440×1440, 1280×720 and 390 px.
3. Show me each page before and after, and take my corrections in rounds until I write "approved" for a page.
4. Record each approved page in NAVIGATION.md section 15 as in S17. A page not approved keeps this step "stopped".
End as in PROMPTS.md.
```

---

## S18 WP-09f and WP-10: build Statystyki and Start; the one-page home leaves

```text
Read docs/overhaul/BRIEF.md, docs/overhaul/STATUS.md, docs/overhaul/PROMPTS.md ("Design first, then build"), docs/overhaul/NAVIGATION.md (section 15 above all) and docs/overhaul/ROADMAP.md sections WP-09 (the common part and part 09f) and WP-10. You are running step S18: building WP-09f, Statystyki, Rankingi and Przygotowanie do meczu, and WP-10, Start, with the one-page home leaving. Build exactly the designs approved in NAVIGATION.md section 15; make no design decisions: anything they do not settle is a question in STATUS.md with your recommendation, not an invention. Przygotowanie do meczu is a page of its own outside the tabs (version Pasy); its maths stays the live tool's (src/lib/draft-prep), and the prototype's proxy to the public site (navigation/prep-feed) must not be copied: the real page reads the tournament's games from PostgreSQL. The quick games are not approved: the three live ones move as they are, the ten new ones wait for S17c. Przegląd's small Elo chart is built like Ranking Elo (section 15), not as the prototype's Przegląd draws it.
1. Two implementer agents in parallel, branches and worktrees wp/09f-stats and wp/10-start from overhaul, briefed as in S15. 09f: every page on WP-15's getCachedDataset and computeTournament, the catalogue moved into src/features/stats, Rankingi on server data, each page's code loaded on first use and the next likely pages prefetched. 10: (legacy)/page.tsx moves into (site); the moment and countdowns computed in the browser; FullScreenHomePage, HomeNavigationContext, useSnapScroll, the dot navigation, Footer, HeroGate and what only they use are deleted; every ?view= address redirects on the server. The Start branch merges after the stats branch, since its teasers link to stats pages.
2. An Opus reviewer per branch. For 09f: the hub's season totals, every page and Rankingi equal the published numbers for the four tournaments (the WP-15 parity); src/lib/stats-lab/build-dataset.ts and /api/stats/dataset have no user left on the new platform; /stats and /rankings redirect. For 10, standing in for the Fable review: every old address of the one-page home of the four tournaments opens its place with no client redirect (tested); /<slug> and /<slug>.rsc in PLATFORM_PAGES with the forward rule checked (WP-08.md point 6); drafts and unknown slugs as WP-08; the prototype still builds. For both: every kept row built as approved or listed with its package; the real page compared with the approved prototype screen at 1920×1080, 2560×1440, 3440×1440 and 390 px, dark and light, at every WP-86 moment (a difference is a defect unless real data forces it, and then it is listed); data equal to the published for the four tournaments (parity test); nothing time-dependent in the HTML; no font jump and preloads exact (scripts/measure/filmstrip.ts); the replaced S12 view and the old home's section deleted, their ?view= addresses redirecting; the WP-08 recipe, entries.mjs, the site map, npm run ratchet.
3. Fixes, merge both with --no-ff, full checks, rebuild the local build. Show me each real page next to its approved prototype screen at 1920×1080, 3440×1440 and on a phone at every WP-86 moment, and the rows left for later packages.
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
