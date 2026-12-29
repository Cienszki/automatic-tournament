// teams: Drużyny of a tournament's site: the band of teams, a team's page and a player's panel, for
// every tournament format, before the draw and after it.
// Owns what they show and how (the order of the teams, their numbers beside each other, their matches,
// how they play, a player's season), and the colour and shape stored with each logo (crest.ts). The
// numbers themselves are the stats feature's; addresses are the site feature's. Does not own
// registration or roster changes (WP-17, WP-18), a team's own view (WP-10) or a match's window (WP-09c).
// Entry points: teamsSeason, findTeam, findPlayer, bandTeams, teamPage, playerPage (pure); the server
// reads are in queries.ts, the components in view.ts.

export { bandTeams, nameFits, signUps, type BandTeam, type NameFits, type SignUps } from './domain/band';
export { teamDirectory, type TeamHeader } from './domain/directory';
export type { HeroFace, HeroFaces } from './domain/heroes';
export type { Words } from './domain/matches';
export { heroesOfPlayer, playerPage, type PlayerPage } from './domain/player-page';
export { findPlayer, findTeam, teamsSeason, type Season, type SeasonInput, type TeamsRows } from './domain/season';
export { takesPart } from './domain/status';
export { heroesOf, teamPage, type TeamPage } from './domain/team-page';
