// The stats hub's pages as words: each page's id, title, one line and where it sits (the overview
// gallery, the "play" column, or a group of the advanced index). The hub's catalogue
// (src/components/stats-hub/catalog.ts) adds each page's icon and code; anything that needs only the
// words (the site's search index, the addresses) reads them here without loading a page's code.

export type PageGroup = 'main' | 'play' | 'players' | 'teams' | 'heroes' | 'records';

export interface StatsPageInfo {
  id: string;
  title: string;
  /** Title for tournaments that play in rounds (league, Swiss), when it differs */
  roundTitle?: string;
  /** One line for the dropdown and the advanced index */
  blurb: string;
  group: PageGroup;
}

export const STATS_PAGES: readonly StatsPageInfo[] = [
  // ── Overview gallery ────────────────────────────────────────────────
  { id: 'rankingi', title: 'Rankingi', blurb: 'Punkty fantasy na każdej pozycji i ranking drużyn', group: 'main' },
  { id: 'rekordy', title: 'Rekordy', blurb: 'Najlepsze pojedyncze występy i kto ich goni', group: 'main' },
  { id: 'liderzy', title: 'Liderzy', blurb: 'Podium w każdej statystyce — średnio, łącznie, w jednej grze', group: 'main' },
  { id: 'bohaterowie', title: 'Bohaterowie', blurb: 'Kto rządzi draftem: picki, bany i skuteczność', group: 'main' },
  { id: 'druzyna-tygodnia', title: 'Drużyna tygodnia', roundTitle: 'Drużyna kolejki', blurb: 'Najlepsza seria na każdej pozycji, na mapie', group: 'main' },
  { id: 'osiagniecia', title: 'Osiągnięcia', blurb: 'Brąz, srebro i złoto — kto co już zdobył', group: 'main' },
  { id: 'elo', title: 'Ranking Elo', blurb: 'Siła drużyn po każdej grze i szanse w meczu', group: 'main' },

  // ── Play ───────────────────────────────────────────────────────────
  { id: 'dotadle', title: 'Dotadle', blurb: 'Zgadnij gracza, bohatera i drużynę dnia', group: 'play' },
  { id: 'kto-to', title: 'Kto to?', blurb: 'Quiz z liczb sezonu — im mniej podpowiedzi, tym więcej punktów', group: 'play' },
  { id: 'wyzej-nizej', title: 'Wyżej czy niżej', blurb: 'Która liczba jest większa? Graj na serię', group: 'play' },

  // ── Advanced ───────────────────────────────────────────────────────
  { id: 'dossier', title: 'Dossier gracza', blurb: 'Radar, dziennik gier, pula bohaterów i rekordy osobiste', group: 'players' },
  { id: 'gielda', title: 'Giełda graczy', blurb: 'Forma jako kurs akcji — wzrosty, spadki, blue chipy', group: 'players' },
  { id: 'tiery', title: 'Lista tierów', blurb: 'S–D z danych — i Twoja własna lista do porównania', group: 'players' },
  { id: 'blizniacy', title: 'Bliźniacy', blurb: 'Kto gra najbardziej jak Ty — i kto zupełnie inaczej', group: 'players' },
  { id: 'odciski', title: 'Odciski drużyn', blurb: 'Styl gry każdej drużyny na tle reszty ligi', group: 'teams' },
  { id: 'kolekcja', title: 'Kolekcja bohaterów', blurb: 'Iloma bohaterami zagrała każda drużyna', group: 'teams' },
  { id: 'draft', title: 'Pokój draftu', blurb: 'Co wybierano w każdym kroku draftu', group: 'heroes' },
  { id: 'meta', title: 'Meta tygodnia', blurb: 'Kto rośnie, a kto spada w drafcie', group: 'heroes' },
  { id: 'konstelacja', title: 'Duety i kontry', blurb: 'Najlepsi towarzysze i najtrudniejsi rywale każdego bohatera', group: 'heroes' },
  { id: 'historie', title: 'Historie', blurb: 'Najlepsze momenty sezonu jako relacje', group: 'records' },
  { id: 'kronika', title: 'Kronika rekordów', blurb: 'Jak padał każdy rekord, krok po kroku', group: 'records' },
  { id: 'laboratorium', title: 'Laboratorium', blurb: 'Dowolne dwie statystyki na wykresie albo w tabeli', group: 'records' },
];

/** A league and a Swiss play in rounds, not weeks. */
export const playsRounds = (type?: string): boolean => type === 'league' || type === 'swiss';

/** The page's title for this tournament type. */
export const statsPageTitle = (p: StatsPageInfo, type?: string): string => (playsRounds(type) && p.roundTitle ? p.roundTitle : p.title);
