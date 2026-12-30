// formats: stages, standings, ranking rules, brackets and Swiss (ADR-14).
// Owns how a stage orders its teams: the ranking rules a stage stores and the pure function
// that turns teams and match results into a table. It does not own results (the `results`
// feature) or stored data; callers map their rows to the plain inputs in ranking/types.ts.
// Entry points: computeStandings, parseRankingRules, defaultRankingRules, bracketRounds (which round of
// a bracket a match is, named in one place).

export { computeStandings } from './domain/standings';
export { countsForStandings, nobodyPlayed, seriesOutcome, type SeriesOutcome } from './domain/series';
export { orderTeams, type OrderedTeams, type OrderOptions, type RankedTier } from './domain/ranking/engine';
export { defaultRankingRules, ROUND_ROBIN_DEFAULT, SWISS_DEFAULT } from './domain/ranking/defaults';
export {
  parseRankingRules,
  rankingRulesSchema,
  isDecisionTiebreaker,
  TIEBREAKER_IDS,
  AUTOMATIC_TIEBREAKERS,
  DECISION_TIEBREAKERS,
  type RankingRules,
  type PointsRule,
  type ManualOrder,
  type TiebreakerId,
} from './domain/ranking/schema';
export { TIEBREAKERS } from './domain/ranking/tiebreakers/catalogue';
export type { Tiebreaker, TiebreakStep } from './domain/ranking/tiebreaker';
export type { RankingContext } from './domain/ranking/records';
export { columnName, comesDownFrom, comesFrom, roundName, type RoundTranslator } from './domain/bracket/round-words';
export { bracketShape, isFinalRound, sectionOf, type BracketBand, type BracketSection, type BracketShape, type ColumnHeading, type PlacedMatch, type ShapeMatch } from './domain/bracket/shape';
export { bracketPlaces, championOf, eliminated, fieldOf, placesSoFar, readBracket, teamsOf, tiersOf, type Bracket, type BracketResult, type PlacedTier } from './domain/bracket/places';
export { isClosedSlot, isOpenSlot, slotCandidates, type SlotMatch } from './domain/bracket/slots';
export { advancing, cutLines, placeMarks, type BracketAhead, type CutLine, type Highlight, type LineMeaning, type PlaceMark } from './domain/table/marks';
export { tieNotes, type TieNote } from './domain/table/ties';
export {
  buildQualifier, lanSeed, swissOver, type Qualifier, type QualifierDecisions, type QualifierMatch, type QualifierPlace, type QualifierResult, type QualifierStage, type QualifierState,
  type QualifierTie, type SeriesRecord,
} from './domain/lan-qualifier/model';
export { qualifierResults, sentOn, type QualifierRow } from './domain/lan-qualifier/results';
export { bracketRounds, type BracketRound, type RoundKind, type RoundMatch } from './domain/bracket/rounds';
export type {
  MatchKind,
  MatchStatus,
  OpenTie,
  StandingRow,
  Standings,
  StandingsInput,
  StandingsMatch,
  StandingsTeam,
  TeamId,
  TeamRecord,
  TiebreakerValue,
} from './domain/ranking/types';
