// content: the organizer's own pages: the rulebook, the prizes and the privacy policy.
// Owns the rule of a prize (who gets it), the race for it, and the rulebook's numbers, addresses and
// reads. Does not own the statistics and tables a prize looks at (stats, formats), the assistant's
// answers (src/app/api/rules-assistant) or the organizer's editing (WP-18).
// Entry points: buildRace, buildRulebook (pure); the server reads getPrizeRace and getRulebook are
// in queries.ts, each page's components in its own file (view-rules.ts, view-prizes.ts, view-privacy.ts).

export { buildRace, needsStatistics, prizesPlace, type PrizeItem, type PrizeRow, type PrizesPlace, type PrizeTeam, type RaceFacts, type RaceLine, type Standing } from './domain/race';
export { parsePrizeRule, PRIZE_ROLES, prizeRuleSchema, type PrizeRole, type PrizeRule } from './domain/prize-rule';
export { buildRulebook, sectionOf, type Rule, type RulebookRow, type RulebookSection } from './domain/rulebook';
export { finalMatch, finalPlaces, placesOfTeams, stillIn, type Running } from './domain/placings';
export type { Contest, ContestGroup, ContestMatch, ContestStage } from './domain/contest';
export type { Leader } from './domain/leaders';
