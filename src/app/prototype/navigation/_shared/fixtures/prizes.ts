// FIXTURE: the prizes by category. Wiosenna Furia's are copied from the organizer's own graphic, and
// their pictures are cut out of it (`cut`: left, top, width, height in its 1400 × 700). DEMO is
// invented, for a tournament whose prizes page is off (`&prizes=demo`): money, a bronze, special
// prizes, and one the organizer has hidden.

import type { TournamentSlug } from '../types';

export interface Prize { category: string; details: string; description?: string; visible?: boolean; cut?: readonly [number, number, number, number] }
export interface PrizeList { prizes: Prize[]; footnote?: string }

export const PRIZES: Partial<Record<TournamentSlug, PrizeList>> = {
  wiosenna: {
    prizes: [
      { category: 'Zwycięzcy', details: '5× DM 5 Blink S', cut: [226, 194, 116, 130] },
      { category: 'Zwycięzcy', details: '5× kufel pamiątkowy*', cut: [538, 196, 100, 120] },
      { category: 'Zwycięzcy', details: '5× puzzle pamiątkowe*', cut: [808, 192, 142, 118] },
      { category: 'Zwycięzcy', details: '5× dyplom', cut: [1096, 188, 92, 126] },
      { category: 'Drugie miejsce', details: '5× podkładka DM XL', cut: [262, 520, 206, 122] },
      { category: 'Drugie miejsce', details: '5× kufel pamiątkowy*', cut: [656, 518, 110, 126] },
      { category: 'Drugie miejsce', details: '5× dyplom', cut: [972, 508, 98, 134] },
    ],
    footnote: '* Grafiki kufli i puzzli zostaną wykonane po turnieju',
  },
};

export const DEMO: PrizeList = {
  prizes: [
    { category: 'Mistrz', details: '5000 zł' },
    { category: 'Mistrz', details: 'Puchar i złote medale' },
    { category: '2. miejsce', details: '2500 zł' },
    { category: '2. miejsce', details: 'Srebrne medale' },
    { category: '3. miejsce', details: '1000 zł' },
    { category: '3. miejsce', details: 'Brązowe medale' },
    { category: 'MVP finałów', details: 'Klawiatura mechaniczna', description: 'Wybierają komentatorzy' },
    { category: 'Najlepszy support', details: 'Słuchawki', description: 'Najwyższa średnia punktów fantasy na pozycjach 4 i 5' },
    { category: 'Nagroda niespodzianka', details: 'Jeszcze nieogłoszona', visible: false },
  ],
};
