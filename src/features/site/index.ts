// site: the frame of a tournament's public site (NAVIGATION.md, WP-09b): every address and what
// Escape goes up to, the rail's words and where each opens, the old addresses and today's stand-ins,
// the search index, and the readable names of teams and players in addresses. Does not own any place's page (each feature draws its own) nor who a
// visitor is (accounts, teams).
// Entry points: parsePath, pathOf, parentOf (domain/places); navigationModel (domain/navigation);
// pathNow, oldHomeRedirect (domain/redirects); teamSlugs, playerSlugs (domain/slugs); buildSearchIndex, search (domain/search). The frame's
// components (SiteFrame, PageColumn) are in frame.ts; the server reads in queries.ts.

export { ID, STEP, STATS_PATHS, STATS_OVERVIEW_IDS, depthOf, isOfOneEdition, parentOf, parsePath, pathOf, placeOfSegments, samePlace, type Place, type PlaceKind } from './domain/places';
export {
  CATEGORY_IDS, CATEGORY_PAGES, GUEST, WORDS, categoryOf, categoryPlaces, navigationModel, phonePlaces, railPlaces, shownWords, statsOrder, wordOf, wordPlace,
  type CategoryId, type NavEntry, type NavigationInput, type NavigationModel, type SiteFeatures, type TablesDoor, type Visitor, type Word,
} from './domain/navigation';
export { BUILT_KINDS, hrefOf, isBuilt, oldHomePlace, oldHomeRedirect, oldIdRedirect, pathNow } from './domain/redirects';
export { playerSlugs, teamSlugs, type NamedMember, type NamedTeam } from './domain/slugs';
export { liveKey, type Ahead, type ComingMatch, type LiveMatch, type LiveState, type LiveTeam } from './domain/live';
export { SEARCH_GROUPS, buildSearchIndex, fold, search, type SearchGroup, type SearchIndex, type SearchItem, type SearchResult, type SearchSource } from './domain/search';
