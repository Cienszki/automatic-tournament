# Changelog

All notable changes to the website are listed here, newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Caster corner at `/[slug]/caster`, and requests for the caster role that admins approve.
- Every caster of a tournament is told about new and moved match times ("Mecze do castowania"), not only the casters already assigned to the match.
- Every notification can turn its kind off: a "Wyłącz takie powiadomienia" button in Discord messages, and a bell-off button on each item in the bell. Turned-off kinds are listed in the bell's settings with "Włącz".

### Changed

- New platform (not deployed): pages send about half the script and about half the requests; CI stops a change that makes a page heavier. Limits on lookups and questions are counted across all servers, and a mistyped address can never stand in for a real page.
- New platform (not deployed): Start is a page of its own instead of one long snapping page; it says what happens now, and every old address of the home page leads to its new place.
- New platform (not deployed): Statystyki, Rankingi and Przygotowanie do meczu have new designs and open with their numbers already in the page; match preparation uses the tournament's own games.
- New platform (not deployed): on a phone a bracket and a Swiss show one round at a time; on a computer a large bracket scrolls sideways. Drużyny opens with the team that plays next, and has a list of all teams on a phone. A rule's number copies its link, and every prize has its name.
- New platform (not deployed): the match window shows the game being played, opens last hits and hero damage with a tap on a phone, keeps each player's most played heroes beside the name, and numbers the semifinals and quarterfinals teams will come from; a winner's name is brighter.
- New platform (not deployed): the standings are called "Drabinka", with a bracket icon, once a tournament's playoffs start; touch tablets get the phone's navigation; the current place is easier to see; search forgives typos and recovers after a failed load.
- New platform (not deployed): tables are split into named parts, each group has its own tab with every result, and team logos load ahead of the pages that show them.
- New platform (not deployed): teams, schedule and the match dialog come from PostgreSQL in the first response and keep the old pages' look; team names fit their cards at every width.
- New platform (not deployed): a tournament's fonts and background are there in the first paint, without a loading screen; team logos are loaded at the size shown.

### Fixed

- New platform (not deployed): a match nobody came to gives no points to either team.
- New platform (not deployed): Swiss and LAN brackets fit the screen in Firefox; the match window shows every ban and statistic with three games; the tournament's background lights are back on every page.
- Linking a Discord that already has its own account (made by "Zaloguj przez Discord", with cards but no team or role) offers to merge that account instead of refusing: its cards, card-game ranking, Steam account and inbox move over, and where both accounts have cards for the same tournament the player chooses which collection stays.
- Steam profile links resolve without the Steam API key (public profile page as a fallback), so a revoked key no longer breaks the lobby whitelist or saves standins with an empty Steam id, which got them kicked from bot lobbies.
- A standin can no longer be approved without a readable Steam account.
- Match sync names the cause when Steam rejects the API key, instead of a raw 403.
- Error toasts stay 20 seconds and have a "Kopiuj" button.
