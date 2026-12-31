// stats: everything derived from results (ADR-11). Owns computeTournament, the one pure function
// from a tournament's rows to the stats hub's dataset and season numbers, the standings of every
// group (through the formats feature) and the rankings page. Nothing derived is stored.
// Does not own results (matches, games, performances: the `results` feature) or fantasy scoring
// (WP-16). Entry points: computeTournament (pure); the server reads loadTournamentInput, getDataset
// and its cached public form getCachedDataset are in queries.ts.

export { computeTournament, type TournamentStats } from './domain/compute';
export { buildDataset } from './domain/dataset/build-dataset';
export { deriveModel, type GameX, type Model, type Perf, type PlayerX, type TeamX } from './domain/derive';
export { rankPlayers, type RankMode, type RankRow } from './domain/rank';
export { METRICS, type MetricKey } from './domain/metrics';
export { allHeroes, heroAttr, heroIcon, heroImg, heroName, type HeroAttr } from './domain/heroes';
export { buildOverview, type OverviewData } from './domain/overview';
export { playsRounds, STATS_PAGES, statsPageTitle, type PageGroup, type StatsPageInfo } from './domain/pages';
export { radarHeroes } from './domain/radar';
export { newestRecords, RECORD_METRICS, type NewestRecord, type RecordKey } from './domain/records';
export { performanceRankings, RANKING_ROLES, type PerformanceRankings, type RankingEntry, type RankingRole } from './domain/rankings';
export { avgScore, eloNow } from './domain/season';
export { seasonSummary, type PlayerRef, type SeasonSummary } from './domain/season-summary';
export { statsDirectory, type StatsDirectory, type StatsLinks } from './domain/views/directory';
export { leadersView } from './domain/views/leaders';
export { teamOfTheWeekView } from './domain/views/team-of-the-week';
export { achievementsView } from './domain/views/achievements';
export { chronicleView, recordsView } from './domain/views/records';
export { storiesView } from './domain/views/stories';
export { labView } from './domain/views/lab';
export { dossierView } from './domain/views/dossier';
export { stocksView } from './domain/views/stocks';
export { twinsView } from './domain/views/twins';
export { tiersView } from './domain/views/tiers';
export { eloView } from './domain/views/elo';
export { fingerprintsView } from './domain/views/fingerprints';
export { collectionView } from './domain/views/collection';
export { draftView, heroesView, matchupsView, metaView } from './domain/views/heroes';
export { overviewView } from './domain/views/overview';
export { pastView, type PastSeason } from './domain/views/past';
export { rankingsView } from './domain/views/rankings';
export { standingsPerGroup, type GroupStandings, type StandingsRows } from './domain/standings';
export type * from './domain/input';
export type { StatsDataset } from './domain/types';
