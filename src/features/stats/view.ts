// The components of Statystyki, for its routes (`src/app/[tournamentSlug]/(site)/stats`). Apart from
// index.ts so that what needs only the numbers does not load the components and their style sheet. The
// pages are not listed here: each route takes its own from `./pages/<page>`, so a page's code loads only
// with that page. The second half is what match preparation (`draft-prep`) draws with, in the same look.

export { StatsProvider, StatsSection } from './components/stats-context';
export { StatsTabs } from './components/StatsTabs';
export { NothingYet } from './components/NothingYet';

export { Slim, StatsPage, useFormOf, useRoom, Wide } from './components/kit/form';
export { Crest, Face, Fit, HeroWide, Stand, To, Words } from './components/kit/parts';
export { mist } from './components/mist';
export { useSeasonModel } from './components/season-model';
export { useStats, vars } from './components/stats-context';
export { useChoice } from './components/use-choice';
