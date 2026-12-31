// The components of Przygotowanie do meczu, for its routes (`src/app/[tournamentSlug]/(site)/prep`). Apart
// from index.ts so that a job that only stores games does not load the components and their style sheet.
// The first screen and the tool are separate files: `./components/Start` and `./components/Prep` load
// only with their own page.

export { PrepSeason } from './components/prep-state';
