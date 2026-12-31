// The components of Statystyki, for its routes (`src/app/[tournamentSlug]/(site)/stats`). Apart from
// index.ts so that what needs only the numbers does not load the components and their style sheet. The
// pages are not listed here: each route takes its own from `./pages/<page>`, so a page's code loads only
// with that page.

export { StatsProvider } from './components/stats-context';
export { StatsTabs } from './components/StatsTabs';
