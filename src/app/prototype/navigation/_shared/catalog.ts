// The stats pages of the prototype: the live catalogue's, without Wyścig, and the quick games drawn in design
// round 10 (WP-98), which exist only here until the owner chooses some.

import { PAGE_BY_ID as LIVE_BY_ID, PAGES as LIVE, pageTitle as liveTitle } from '@/components/stats-hub/catalog';
import type { StatsPageInfo } from '@/features/stats/domain/pages';

/** The race of players is out (owner, 2026-12-31). */
export const LIVE_PAGES = LIVE.filter((p) => p.id !== 'wyscig');
export const GAMES: readonly StatsPageInfo[] = ([
  ['gry', 'Wszystkie gry', 'Szybkie gry z danych turnieju'],
  ['pary', 'Pary', 'Połącz graczy z ich bohaterami'],
  ['polaczenia', 'Połączenia', 'Szesnaście nazw, cztery ukryte grupy'],
  ['slowko', 'Słówko', 'Zgadnij nazwę bohatera w sześciu próbach'],
  ['zblizenie', 'Zbliżenie', 'Poznaj bohatera po fragmencie'],
  ['kolejnosc', 'Kolejność', 'Ustaw graczy od najmniejszej do największej liczby'],
  ['krata', 'Krata', 'Dziewięć pól, dziewięciu różnych graczy'],
  ['kto-wygral', 'Kto wygrał?', 'Wskaż zwycięzcę po samym drafcie'],
  ['awans', 'Awans', '2048 z herbami drużyn'],
  ['miny', 'Miny Techiesa', 'Saper na polu Techiesa'],
  ['last-hit', 'Last hit', 'Minuta na linii: dobijaj creepy'],
] as const).map(([id, title, blurb]) => ({ id, title, blurb, group: 'play' as const }));
export const GAME_IDS: ReadonlySet<string> = new Set(GAMES.map((g) => g.id));

export const PAGES: readonly StatsPageInfo[] = [...LIVE_PAGES, ...GAMES];
export const PAGE_BY_ID: ReadonlyMap<string, StatsPageInfo> = new Map(PAGES.map((p) => [p.id, p]));
export const pageTitle = (p: StatsPageInfo, type?: string): string => { const live = LIVE_BY_ID.get(p.id); return live ? liveTitle(live, type) : p.title; };
