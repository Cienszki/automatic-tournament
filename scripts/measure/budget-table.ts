// The performance budgets (WP-11, TEST_STRATEGY.md level 7). `npm run budgets` compares a production
// build with them, and CI fails when one is exceeded. To see what a page costs now, run it and read the
// tables it prints.
//
// A budget stands a little above what the page costs today, so that a change that adds something has to
// say so here, in the same pull request, where the reviewer sees it. When a page gets lighter, lower its
// number: the run names every budget that has become loose.

/**
 * First-load script of every page, in kB (1000 bytes) after gzip: all files of a first view, the error
 * pages' among them, read from the build. `/x/*` covers the pages below `/x`; the longest match counts.
 * A page without a budget fails, and so does a budget without a page.
 */
export const FIRST_LOAD_KB: readonly (readonly [route: string, kB: number])[] = [
  // The public pages in the frame. React and Next are 107 of each, the shell and the frame 60.
  ['/[tournamentSlug]', 191],
  ['/[tournamentSlug]/schedule', 173],
  ['/[tournamentSlug]/schedule/*', 173],
  ['/[tournamentSlug]/match/*', 173],
  ['/[tournamentSlug]/matches/*', 173],
  ['/[tournamentSlug]/swiss', 177],
  ['/[tournamentSlug]/bracket', 177],
  ['/[tournamentSlug]/lan', 177],
  ['/[tournamentSlug]/tables', 177],
  ['/[tournamentSlug]/tables/*', 177],
  ['/[tournamentSlug]/teams', 187],
  ['/[tournamentSlug]/teams/*', 187],
  ['/[tournamentSlug]/team/*', 173],
  ['/[tournamentSlug]/prizes', 173],
  ['/[tournamentSlug]/privacy', 173],
  ['/[tournamentSlug]/rules', 188],
  ['/[tournamentSlug]/rules/*', 188],
  ['/[tournamentSlug]/stats', 207],
  ['/[tournamentSlug]/stats/*', 200],
  // The games are still the old ones, with framer-motion and the old kit, until their new design is chosen.
  ['/[tournamentSlug]/stats/dotadle', 305],
  ['/[tournamentSlug]/stats/higher-lower', 305],
  ['/[tournamentSlug]/stats/who-is-it', 305],
  // The whole planner runs in the browser: its maths and the names and roles of every hero are 32.
  ['/[tournamentSlug]/prep', 225],
  ['/[tournamentSlug]/prep/*', 235],
];

/**
 * Pages of the old site and of the admin, each replaced by a later package. They may not grow; the
 * ones marked `data` still read Firestore, Storage or Functions in the browser.
 */
export const OLD_PAGES_KB: readonly (readonly [route: string, kB: number, data?: 'data'])[] = [
  ['/', 145],
  ['/_not-found', 145],
  ['/[tournamentSlug]/about', 265],
  ['/[tournamentSlug]/account', 507, 'data'],
  ['/[tournamentSlug]/admin', 492, 'data'],
  ['/[tournamentSlug]/cards', 463, 'data'],
  ['/[tournamentSlug]/cards/duel/*', 468, 'data'],
  ['/[tournamentSlug]/caster', 303],
  ['/[tournamentSlug]/diploma', 411, 'data'],
  ['/[tournamentSlug]/fantasy', 399, 'data'],
  ['/[tournamentSlug]/faq', 265],
  ['/[tournamentSlug]/format-lan', 265],
  ['/[tournamentSlug]/my-team', 501, 'data'],
  ['/[tournamentSlug]/newcaptain', 269],
  ['/[tournamentSlug]/news', 265],
  ['/[tournamentSlug]/pickem', 467, 'data'],
  ['/[tournamentSlug]/register', 434, 'data'],
  ['/creator', 190],
  ['/creator/new', 385, 'data'],
  ['/organizer', 286, 'data'],
  ['/prototype/cards/*', 306],
  ['/prototype/navigation/*', 251, 'data'],
];

export type Device = 'phone' | 'computer';

/** One cold view of a page: nothing in the browser's cache, a visitor who is not signed in. */
export interface PageBudget {
  name: string;
  /** Below the tournament's address. */
  path: string;
  /** Words that the first HTML must already have, before any script. */
  html: readonly string[];
  /** Requests to the site and the kB they bring, without the pictures: the same in every run. */
  requests: number;
  kB: number;
  /**
   * Pictures from the site, and requests to other hosts (pictures of heroes and players). How far ahead
   * of a visitor a browser fetches them depends on the browser, so these budgets have room.
   */
  pictures: number;
  elsewhere: number;
  /** The largest paint on a slow phone (Lighthouse's "slow 4G", CPU four times slower), the median of the runs. */
  lcpMs?: number;
}

/** The seed's league: it is the same in every build, and has no logos of its own (each is one more request). */
export const TOURNAMENT = 'seed-liga';
export const LAYOUT_SHIFT = 0.1;

export const PAGES: readonly PageBudget[] = [
  { name: 'Start', path: '', html: ['Liga testowa'], requests: 27, kB: 305, pictures: 2, elsewhere: 0, lcpMs: 2500 },
  { name: 'Terminarz', path: '/schedule', html: ['Czerwone Smoki'], requests: 26, kB: 282, pictures: 0, elsewhere: 0, lcpMs: 2500 },
  { name: 'Tabela', path: '/tables', html: ['Czerwone Smoki'], requests: 29, kB: 294, pictures: 0, elsewhere: 0, lcpMs: 2500 },
  // Each player's heroes, from Valve's servers.
  { name: 'Drużyny', path: '/teams', html: ['Czerwone Smoki'], requests: 27, kB: 305, pictures: 0, elsewhere: 80, lcpMs: 2500 },
  { name: 'Drużyna', path: '/teams/czerwone-smoki', html: ['Czerwone Smoki'], requests: 28, kB: 306, pictures: 0, elsewhere: 80, lcpMs: 2500 },
  // The largest paint of these two is a hero, and a hero comes out of the mist only once the page's script runs.
  { name: 'Statystyki, Przegląd', path: '/stats', html: ['Żelazna Pięść'], requests: 34, kB: 342, pictures: 32, elsewhere: 3, lcpMs: 4500 },
  { name: 'Statystyki, Liderzy', path: '/stats/leaders', html: ['Czerwone Smoki'], requests: 32, kB: 346, pictures: 5, elsewhere: 0, lcpMs: 4500 },
  { name: 'Przygotowanie do meczu', path: '/prep', html: ['Czerwone Smoki'], requests: 35, kB: 349, pictures: 0, elsewhere: 0, lcpMs: 2500 },
];

/**
 * One visit from place to place, each after the one before: what the move alone asks for, from the
 * moment the visitor points at the link, so what is fetched in advance counts. Without the pictures.
 */
export interface MoveBudget { name: string; path: string; requests: number; kB: number }

/** The first time the phone's sheet of places opens: a guest's sign-in is got ready, so that Safari lets Google's window open from the tap. */
export const FIRST_SHEET: MoveBudget = { name: 'Arkusz miejsc, pierwszy raz', path: '', requests: 5, kB: 42 };

export const MOVES: readonly MoveBudget[] = [
  { name: 'Start do Terminarza', path: '/schedule', requests: 7, kB: 25 },
  { name: 'Terminarz do Tabeli', path: '/tables', requests: 6, kB: 26 },
  { name: 'Tabela do Drużyn', path: '/teams', requests: 6, kB: 42 },
  // The first page of Statystyki brings the season's names and pictures, once a visit.
  { name: 'Drużyny do Statystyk', path: '/stats', requests: 14, kB: 70 },
  { name: 'Przegląd do Liderów', path: '/stats/leaders', requests: 4, kB: 51 },
];
