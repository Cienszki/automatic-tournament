// scripts/tools/entries.mjs
//
// What people can reach on this site, and why (WP-70). `npm run check:unreachable`
// (scripts/tools/unreachable.mjs) starts its import graph from these addresses only, so a page
// nobody can reach, or an API route nobody calls, cannot hide behind the fact that Next.js would
// still build it.
//
// The rules the check enforces:
//   - Every page, route handler and metadata file under src/app has its address here. A file whose
//     address is missing fails the check ("page without a reason", "API route without a caller").
//   - Every address here has a file. A listed address that no longer exists fails, so the list
//     cannot go stale: delete the entry with the page.
//   - An API route names who calls it, with a reason:
//       `callers`: code files in this repository (bot-worker and scripts included). Each must use
//         the route's path in a string or template literal, not only in a comment; it may not be a
//         test, and one under src/ must itself be reached from a listed address. `via` replaces the
//         path when a caller gets the address elsewhere, for example from an environment variable
//         (then the variable's name must appear in its code); `{ file, via }` sets it for one caller.
//       `external`: a caller outside this repository, in a few words (the community site, Discord
//         or Steam sending the browser back, a link in a Discord message).
//       `planned`: no caller yet; the work package that will call or read it, which must have a
//         heading in docs/overhaul/ROADMAP.md.
//
// An address is the path a visitor types, written with the folder names of src/app: route groups
// such as (legacy) are left out, dynamic segments keep their brackets (`/[tournamentSlug]/caster`).
// Metadata files are listed by what they serve (`/sitemap.xml`, `/[tournamentSlug]/opengraph-image`).
// The layout, error, not-found and loading files of a folder count as reached when a listed address
// lives in that folder or below it; they need no entry of their own.

/** Pages, redirects of old addresses and metadata routes: address -> reason. */
export const PAGES = {
  // ── The main site of a tournament (SCREENS.md 2) ──
  '/[tournamentSlug]': "Start (WP-10): the tournament's first screen and what goes on in it now; the logo and the rail link it",
  '/[tournamentSlug]/rules': "Regulamin in the frame (WP-09g): the rulebook and 'ask the rules'; linked from Start, registration and search",
  '/[tournamentSlug]/rules/[section]': "a section of the rulebook at its own address (NAVIGATION.md 3): the same page open there; the contents and search link it",
  '/[tournamentSlug]/prizes': "Nagrody in the frame (WP-09g), where the organizer switches prizes on; the old pages' navbar, search and the site map link it",
  '/[tournamentSlug]/privacy': "the privacy policy, required by law, in the frame (WP-09g); linked from the account's menu and registration",
  '/[tournamentSlug]/teams': "Drużyny in the frame (WP-09e): the first team of the band open; the rail's Drużyny",
  '/[tournamentSlug]/schedule': "Terminarz on the step of the live or next match (WP-09c); the rail's Terminarz",
  '/[tournamentSlug]/schedule/[step]': "one step of Terminarz: a round, a matchday, a page of days (WP-09c); its folder tabs",
  '/[tournamentSlug]/tables': "Tabela: every group or division, or the qualifier's tables (WP-09d); the rail's word while there is no Swiss and no bracket played",
  '/[tournamentSlug]/tables/[group]': 'one group or division with who played whom (WP-09d); linked from its table and from Terminarz',
  '/[tournamentSlug]/swiss': "the Swiss chart (WP-09d); the rail's Drabinka in a Swiss tournament, a folder tab",
  '/[tournamentSlug]/lan': "the LAN of a Swiss tournament (WP-09d); a folder tab, the rail's word once it starts",
  '/[tournamentSlug]/bracket': "the playoffs' bracket (WP-09d); a folder tab, the rail's word once they start",
  '/[tournamentSlug]/matches/[matchId]': "a match's address (NAVIGATION.md 3): its step of Terminarz with the match window over it (WP-09c); shared links and the search",
  '/[tournamentSlug]/(.)matches/[matchId]': "the match window over the page it was opened from (an intercepting route in the frame's `sheet` slot, WP-09c)",
  '/[tournamentSlug]/stats': "Statystyki (WP-09f): Przegląd, the season in one screen; the rail's Statystyki",
  '/[tournamentSlug]/stats/rankings': 'Rankingi (WP-09f): the best of each position and the best teams; a folder tab of Statystyki',
  '/[tournamentSlug]/stats/leaders': 'Liderzy (WP-09f): the best three of each statistic; a folder tab',
  '/[tournamentSlug]/stats/team-of-the-week': 'Drużyna tygodnia or kolejki (WP-09f): the best five of a round or a week; a folder tab',
  '/[tournamentSlug]/stats/achievements': "Osiągnięcia: the medals of the season (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/records': "Rekordy: the best single games (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/chronicle': "Kronika: how each record changed hands (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/stories': "Historie: what the season is remembered by (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/lab': "Laboratorium: any two numbers against each other (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/dossier': "Dossier: everything about one player (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/stocks': "Giełda formy: how a player's form went (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/tiers': "Tiery: players in tiers, to put in order oneself (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/twins': "Bliźniacy: who plays alike (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/elo': "Ranking Elo: the teams over the season (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/fingerprints': "Odciski: how a team plays (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/collection': "Kolekcja: the heroes a team has played (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/heroes': "Bohaterowie: picks, bans and wins of every hero (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/draft': "Draft: the order of picks and bans (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/meta': "Meta: how the heroes changed over the season (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/matchups': "Duety i kontry: heroes together and against each other (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/dotadle': "the quick game Dotadle, as it was (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/who-is-it': "the quick game Kto to?, as it was (WP-09f); a folder tab",
  '/[tournamentSlug]/stats/higher-lower': "the quick game Wyżej, niżej, as it was (WP-09f); a folder tab",
  '/[tournamentSlug]/prep': "Przygotowanie do meczu (WP-09f): the two teams are chosen; linked from Przegląd's radar, a match and search",
  '/[tournamentSlug]/prep/[us]/[them]': 'Przygotowanie do meczu of one pair of teams (WP-09f): the match window links it',
  '/[tournamentSlug]/pickem': "pick'em, where the organizer switches it on (SCREENS.md 4.2); the rail's Pick'em, Start",
  '/[tournamentSlug]/fantasy': 'fantasy: kept for WP-16 (SCREENS.md 4.2); no link today, also when an organizer switches it on',
  '/[tournamentSlug]/cards/duel/[id]': 'a card duel: the challenge link one player sends another (SCREENS.md 3)',
  '/[tournamentSlug]/opengraph-image': "the tournament's preview image for shared links",

  // ── Signed-in people ──
  '/[tournamentSlug]/account': 'the account: profile, linked accounts and the captain\'s team; the footer and notifications link it',
  '/[tournamentSlug]/my-team': "Letnia's own team page; for newer tournaments a redirect to the account",
  '/[tournamentSlug]/register': 'registration of a team, the button on Start (WP-17 and WP-43 rebuild it)',
  '/[tournamentSlug]/newcaptain': 'a new captain redeems the code an admin gave; stays until the hand-over of ORGANIZER_UX.md 5.6 replaces it',
  '/[tournamentSlug]/caster': 'the caster corner, version 1 (owner, 2026-12-03); casters reach it from their account',

  // ── The organizer ──
  '/[tournamentSlug]/admin': "the tournament's admin panel",
  '/[tournamentSlug]/diploma': 'the diploma maker; WP-18 moves it into the admin panel',
  '/organizer': "the organizer's page: their tournaments and series (WP-43 and WP-46 replace it)",
  '/creator': 'the tournament creator: template choice (WP-43 replaces it)',
  '/creator/new': "the tournament creator's wizard (WP-43 replaces it)",

  // ── Old addresses that were shared: redirects ──
  '/': 'the bare domain: sends visitors to the main tournament',
  '/[tournamentSlug]/rankings': 'old address: redirect to Rankingi, a page of Statystyki (WP-09f)',
  '/[tournamentSlug]/stats/advanced': 'old address: Zaawansowane is gone, redirect to Statystyki (WP-09f)',
  '/[tournamentSlug]/stats/race': 'old address: Wyścig is gone, redirect to Statystyki (WP-09f)',
  '/[tournamentSlug]/stats/constellation': 'old address: redirect to Duety i kontry (WP-09f)',
  '/[tournamentSlug]/cards': "the card game on a page of its own; the rail's Gra karciana, Start",
  '/[tournamentSlug]/karty': 'old address (Polish, the testers\' link): redirect to the card game',
  '/[tournamentSlug]/konto': 'old address (Polish): redirect to the account',
  '/[tournamentSlug]/teams/[teamId]': "a team's page (WP-09e): the band, the site map and search link it",
  '/[tournamentSlug]/team/[teamId]': "a team by its id (WP-09e): the middleware sends every old address of a team here, and it answers with the readable one",
  '/[tournamentSlug]/team/[teamId]/[playerId]': "a player by their team's id and their own (WP-09e), as above",
  '/[tournamentSlug]/match/[matchId]': "a match by its id (WP-09e): the middleware sends every old address of a match here, and it answers with the readable one",
  '/[tournamentSlug]/teams/[teamId]/players/[playerId]': "a player's panel in the team's page (WP-09e): the line-up and search link it",
  '/[tournamentSlug]/groups': 'old address (in the old site map): redirect to Tabela (WP-09d)',
  '/[tournamentSlug]/divisions': 'old address (in the old site map): redirect to Tabela (WP-09d)',
  '/[tournamentSlug]/divisions/[divisionId]': 'old address of one division: redirect to its page by its name (WP-09d)',
  '/[tournamentSlug]/playoffs': 'old address (in the old site map): redirect to the bracket or the LAN (WP-09d)',
  '/[tournamentSlug]/about': 'old address (in the old site map): redirect to the home page (WP-70)',
  '/[tournamentSlug]/faq': 'old address (in the old site map): redirect to the home page (WP-70)',
  '/[tournamentSlug]/news': 'old address, also in old notifications: redirect to the home page (WP-70)',
  '/[tournamentSlug]/format-lan': 'old address of the LAN preview: redirect to the home page (WP-70)',

  // ── Prototypes the owner plays with ──
  '/prototype/navigation/[[...path]]': 'the navigation prototypes (WP-69); stay until the chosen navigation is merged (S12d)',
  '/prototype/navigation/prep-feed/[what]': 'the match preparation of the navigation prototype reads the public site through it, in development only (WP-98)',
  '/prototype/cards/game': "the card game's match screen against the computer (WP-55); the card game packages build on it",
  '/prototype/cards/match': "the three versions of the card game's match screen (WP-54), the reference for WP-55",

  // ── Metadata ──
  '/sitemap.xml': 'the site map for search engines',
  '/robots.txt': 'the rules for crawlers',
};

/**
 * API routes: address -> who calls them.
 * @type {Record<string, { callers?: Array<string | { file: string, via: string }>, via?: string, external?: string, planned?: string, reason: string }>}
 */
export const API = {
  // ── Accounts and signing in ──
  '/api/account': { callers: ['src/components/account/AccountPage.tsx', 'src/app/[tournamentSlug]/(legacy)/register/page.tsx'], reason: 'the account: profile and linked accounts' },
  '/api/account/merge': { callers: ['src/components/auth/AccountMergeDialog.tsx'], reason: 'merging two accounts of one person' },
  '/api/login/providers': { callers: ['src/context/AuthContext.tsx'], reason: 'which sign-in methods are on' },
  '/api/login/discord': { callers: ['src/context/AuthContext.tsx'], reason: 'starts signing in with Discord' },
  '/api/login/discord/callback': { callers: ['src/server/accounts/identity.ts'], external: 'Discord OAuth sends the browser back here', reason: 'finishes signing in with Discord; identity.ts names it as the redirect address' },
  '/api/connect/steam': { callers: ['src/context/AuthContext.tsx'], reason: 'starts linking a Steam account' },
  '/api/connect/steam/callback': { callers: ['src/server/accounts/identity.ts'], external: 'Steam OpenID sends the browser back here', reason: 'finishes linking Steam; identity.ts names it as the return address' },
  '/api/checkAdmin': { callers: ['src/lib/auth.ts'], reason: 'is the signed-in person an admin of the tournament (navbar, admin panel)' },
  '/api/validate-steam': { callers: ['src/components/team/MyTeamView.tsx', 'src/app/[tournamentSlug]/(legacy)/admin/tabs/TeamsTab.tsx'], reason: 'checks a Steam profile link when a player is added' },
  '/api/captain-change/redeem': { callers: ['src/app/[tournamentSlug]/(legacy)/newcaptain/page.tsx'], reason: "a new captain redeems the admin's code" },
  '/api/register-pdl-team': { callers: ['src/app/[tournamentSlug]/(legacy)/register/page.tsx'], reason: 'registration of a team' },

  // ── Notifications ──
  '/api/inbox': { callers: ['src/features/accounts/components/use-inbox.ts'], reason: "the account's notifications: the old navbar's bell and the frame's account item" },
  '/api/notify': { callers: ['src/components/admin/NotifyPrompt.tsx', 'src/components/team/MyTeamView.tsx'], reason: 'event hints from pages that write to Firestore themselves' },
  '/api/notify/off': { callers: ['src/server/notify/mute.ts'], external: 'the turn-off link in Discord direct messages', reason: 'turns one kind of notification off from a Discord message' },

  // ── The main site ──
  '/api/stats/dataset': { callers: ['src/components/stats-lab/kit.tsx'], reason: "the stats section's dataset (Firestore), read by the old card lab and caster's corner; Statystyki reads /api/v1/stats/dataset" },
  '/api/stats/img': { callers: ['src/components/stats-lab/kit.tsx', 'src/components/teams-section/fit.ts'], reason: 'same-origin copies of images the stats pages draw onto a canvas' },
  '/api/v1/live': { callers: ['src/features/site/components/live.tsx'], reason: 'the matches being played, asked for only while one is played or about to start (ADR-16, WP-09c)' },
  '/api/v1/search': { callers: ['src/features/site/components/SearchDialog.tsx'], reason: "the frame's search index, loaded the first time search opens (WP-09b)" },
  '/api/v1/start/team': { callers: ['src/features/start/components/Member.tsx'], reason: "a member's own part of Start, asked for after the page is shown (WP-10)" },
  '/api/v1/me/places': { callers: ['src/features/site/components/use-visitor.ts'], reason: "the frame's per-person places: the visitor's team, caster and staff roles (WP-09b)" },
  '/api/v1/stats/section': { callers: ['src/features/stats/section.ts'], reason: "what Statystyki's pages share, for a visitor who comes from another place of the site (WP-11)" },
  '/api/v1/stats/dataset': { callers: ['src/features/stats/components/season-model.ts'], reason: "the season's numbers from PostgreSQL, for what a page of Statystyki draws after a choice, the quick games and match preparation" },
  '/api/rules-assistant': { callers: ['src/features/content/components/rules/talk.ts'], reason: 'the AI that answers questions about the rules' },
  '/api/player-heroes': { callers: ['src/components/team/MyTeamView.tsx'], reason: "a player's heroes in the team views" },
  '/api/casters': { callers: ['src/components/account/CasterDesk.tsx', 'src/features/site/components/use-visitor.ts'], reason: "casters of a match, the caster desk, and the frame's caster check" },
  '/api/caster-requests': { callers: ['src/components/account/AccountPage.tsx', 'src/components/caster-corner/CasterCorner.tsx'], reason: 'asking to cast' },
  '/api/caster-corner': { callers: ['src/components/caster-corner/data.tsx'], reason: "the caster corner's data" },

  // ── Match preparation ──
  '/api/draft-prep/context': { callers: ['src/components/draft-prep/state.tsx'], reason: 'match preparation (Przygotowanie do meczu)' },
  '/api/draft-prep/heroes': { callers: ['src/components/draft-prep/state.tsx'], reason: 'match preparation: hero data' },
  '/api/draft-prep/history': { callers: ['src/components/draft-prep/state.tsx', 'src/components/caster-corner/data.tsx'], reason: "players' public match histories" },
  '/api/draft-prep/matchups': { callers: ['src/features/draft-prep/components/sources.ts', 'src/components/draft-prep/state.tsx'], reason: 'match preparation: matchups' },
  '/api/draft-prep/meta': { callers: ['src/features/draft-prep/components/sources.ts', 'src/components/draft-prep/state.tsx'], reason: 'match preparation: the meta' },
  '/api/draft-prep/resolve': { callers: ['src/features/draft-prep/components/sources.ts', 'src/components/draft-prep/ui.tsx'], reason: 'match preparation: finds a player' },
  '/api/draft-prep/search': { callers: ['src/features/draft-prep/components/sources.ts', 'src/components/draft-prep/ui.tsx'], reason: 'match preparation: player search' },

  // ── The card game ──
  '/api/cards': { callers: ['src/components/card-lab/CardLab.tsx'], reason: "the card game's collection and packs" },
  '/api/cards/duel': { callers: ['src/components/card-lab/duel/useDuel.ts'], reason: 'card duels' },
  '/api/cards/find': { callers: ['src/components/card-lab/PackFinder.tsx'], reason: 'finding card packs on pages' },
  '/api/cards/report': { callers: ['src/components/card-lab/ReportBug.tsx'], reason: "the card game's bug report" },

  // ── The admin panel and the organizer ──
  '/api/manage/ban-team': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/TeamsTab.tsx'], reason: 'admin panel: Drużyny' },
  '/api/manage/bot/accounts': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/bot/accounts/[id]': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/bot/config': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/bot/orchestrate': {
    callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx', { file: 'bot-worker/src/conductor.ts', via: 'WEB_SYNC_URL' }],
    external: 'the Railway bot, at the address in its WEB_SYNC_URL variable (off unless WEB_SYNC_URL and CRON_SECRET are set)',
    reason: "the admin panel's Bot tab runs it by hand; the bot's Conductor can call it every five minutes to drain result syncs and send match reminders",
  },
  '/api/manage/bot/pool-status': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/bot/sessions': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/bot/whitelist': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/BotTab.tsx'], reason: 'admin panel: Bot' },
  '/api/manage/captain-change-code': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/TeamsTab.tsx'], reason: 'admin panel: a code for a new captain' },
  '/api/manage/cards': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/CardsTab.tsx'], reason: 'admin panel: Karty' },
  '/api/manage/casters': { callers: ['src/components/admin/CastersManager.tsx'], reason: 'admin panel: casters' },
  '/api/manage/draft-prep-heroes': { callers: ['src/lib/draft-prep/refresh-client.ts'], reason: "admin panel: refreshes match preparation's hero data" },
  '/api/manage/draft-prep-histories': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchPrepDataCard.tsx'], reason: "admin panel: refreshes players' histories" },
  '/api/manage/extra-match': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/ExtraMatchDialog.tsx'], reason: 'admin panel: an extra match' },
  '/api/manage/hero-video': { callers: ['src/lib/hero-video-bunny-client.ts'], reason: "admin panel: the hero video's uploads" },
  '/api/manage/pdl/delete-game': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/force-import-game': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/force-schedule-match': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/forfeit-match': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/preview-game': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/recalculate-standings': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx', 'src/app/[tournamentSlug]/(legacy)/admin/tabs/DivisionsTab.tsx'], reason: 'admin panel: Mecze and Dywizje' },
  '/api/manage/pdl/revert-forfeit': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/skipped-games': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/pdl/sync-matches': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Mecze' },
  '/api/manage/search-user': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/GeneralTab.tsx', 'src/components/admin/TournamentCreatorsManager.tsx'], reason: 'admin panel: finding a person' },
  '/api/manage/sync-steam-avatars': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/TeamsTab.tsx'], reason: 'admin panel: Drużyny' },
  '/api/manage/tournament-admins': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/GeneralTab.tsx'], reason: 'admin panel: Ogólne' },
  '/api/manage/tournament-creators': { callers: ['src/components/admin/TournamentCreatorsManager.tsx'], reason: 'who may create tournaments' },
  '/api/creator/access': { callers: ['src/components/creator/CreatorAccessGuard.tsx', 'src/app/organizer/page.tsx'], reason: 'may this person use the creator' },
  '/api/pickem/export': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/FantasyPickemTab.tsx'], reason: "admin panel: exports pick'em" },
  '/api/rankings/recalculate': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/StatsTab.tsx'], reason: 'admin panel: Statystyki' },
  '/api/stats/recalculate': { callers: ['src/app/[tournamentSlug]/(legacy)/admin/tabs/StatsTab.tsx', 'src/app/[tournamentSlug]/(legacy)/admin/tabs/MatchesTab.tsx'], reason: 'admin panel: Statystyki and Mecze' },

  // ── Kept for a planned package (SCREENS.md 4.2) ──
  '/api/fantasy/leaderboards': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/fantasy/lineup/[userId]': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/fantasy/playerStats/[playerId]': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/fantasy/players': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/fantasy/save-lineup': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/fantasy/userSummary/[userId]': { planned: 'WP-88 (the Fantasy game, remade)', reason: 'fantasy, which an organizer can switch on; WP-88 reads it for the lineup rules' },
  '/api/import-match': { planned: 'WP-13b and WP-18 read it for result rules', reason: 'importing a game by hand; one way to change a result (SCREENS.md 4.2)' },

  // ── Operations ──
  '/api/platform/ops/invalidate': { callers: ['scripts/measure/lib.ts'], reason: "invalidates a tournament's cache with the ops credential (measurements, operations)" },
  '/api/platform/ops/probe': { callers: ['scripts/measure/lib.ts'], reason: 'timed database reads with the ops credential (measurements)' },
};
