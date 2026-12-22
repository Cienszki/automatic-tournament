// The old pages' frame (the old navbar, footer and loading cover), for `src/app/[tournamentSlug]/(legacy)`
// only. Apart from index.ts so that the pages in the new frame (`(site)`, src/features/site) never load
// the old navbar's code: a module re-exported by index.ts is loaded by every page that imports it.

export { LegacyChrome } from './components/LegacyChrome';
export { TournamentChrome } from './components/TournamentChrome';
