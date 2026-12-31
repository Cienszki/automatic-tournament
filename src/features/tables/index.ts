// tables: Tabela as visitors see it: the groups' and divisions' tables with the organizer's marks,
// one group with its crossbox, the Swiss chart, the LAN qualifier stage by stage and the brackets.
// Owns those pages' content and where Tabela opens in each phase of the season.
// Does not own how a table is ordered or a bracket is laid out (formats), the matches themselves and
// their window (schedule), nor pairing and advancement (WP-34).
// Entry points: buildTablesView (everything the pages draw), formatPreview (before the draw),
// tablesDoor and tablesPlaces (which page Tabela opens and which it has).
// The server reads are in queries.ts, the components (React) in view.ts.

export type { TablesRows } from './domain/rows';
export { tablesData, type GroupTable, type TablesData } from './domain/standings';
export { buildTablesView, meeting, type GroupView, type TablesView } from './domain/view';
export { qualifierRecords, qualifierSections, type QualifierRow, type QualifierSection, type SectionId } from './domain/sections';
export { formatPreview, type FormatPreview, type Registration } from './domain/preview';
export { playoffsStarted, shapeOf, tablesDoor, tablesPlaces, type StageSettings, type TablesShape } from './domain/door';
export { bracketMatches, emptyBracket, openSlot } from './domain/bracket';
export { chartOf, movesOf, plainSwiss, rowLimits, type Chart, type ChartInput } from './domain/chart';
export { fitCss, fitRules, type FitRule } from './domain/fit';
