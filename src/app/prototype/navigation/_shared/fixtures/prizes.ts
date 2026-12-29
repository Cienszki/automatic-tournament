// FIXTURE: the prizes as the new Nagrody needs them: prizes by place, and special prizes with the
// rule that finds their winner. REAL is Wiosenna Furia's own list, its pictures cut out of the
// organizer's graphic (public/prototype-prizes). RICH is invented: money, a bronze, four special prizes.

export type Pic = 'mysz' | 'kufel' | 'puzzle' | 'dyplom' | 'podkladka';
export interface PrizeItem { name: string; /** One for each player. */ n?: number; money?: boolean; pic?: Pic; note?: string }
export interface PlacePrizes { from: number; to: number; items: PrizeItem[] }
export type SpecialRule = 'kills' | 'support' | 'mvp' | 'draw';
export interface SpecialPrize { rule: SpecialRule; name: string; how: string; item: PrizeItem }
export interface PrizePool { places: PlacePrizes[]; specials: SpecialPrize[]; footnote?: string }

const MOUSE: PrizeItem = { name: 'DM 5 Blink S', n: 5, pic: 'mysz', note: 'Mysz bezprzewodowa, po jednej dla gracza' };
const MUG: PrizeItem = { name: 'Kufel pamiątkowy', n: 5, pic: 'kufel', note: 'Grafika powstanie po turnieju' };
const PUZZLE: PrizeItem = { name: 'Puzzle pamiątkowe', n: 5, pic: 'puzzle', note: '1500 elementów, grafika powstanie po turnieju' };
const DIPLOMA: PrizeItem = { name: 'Dyplom', n: 5, pic: 'dyplom', note: 'W ramce, z nickiem gracza' };
const PAD: PrizeItem = { name: 'Podkładka DM XL', n: 5, pic: 'podkladka', note: 'Na całe biurko' };
const money = (zl: string): PrizeItem => ({ name: `${zl} zł`, money: true, note: 'Do podziału w drużynie' });

export const REAL: PrizePool = {
  places: [{ from: 1, to: 1, items: [MOUSE, MUG, PUZZLE, DIPLOMA] }, { from: 2, to: 2, items: [PAD, MUG, DIPLOMA] }],
  specials: [],
};

export const RICH: PrizePool = {
  places: [
    { from: 1, to: 1, items: [money('5000'), MOUSE, PUZZLE, DIPLOMA] },
    { from: 2, to: 2, items: [money('2500'), PAD, DIPLOMA] },
    { from: 3, to: 4, items: [money('500'), DIPLOMA] },
  ],
  specials: [
    { rule: 'mvp', name: 'MVP finału', how: 'Najwięcej punktów fantasy w finale', item: { name: 'DM 5 Blink S', pic: 'mysz', note: 'Mysz bezprzewodowa' } },
    { rule: 'kills', name: 'Rzeźnik', how: 'Najwięcej zabójstw w jednej grze', item: { name: 'Podkładka DM XL', pic: 'podkladka', note: 'Na całe biurko' } },
    { rule: 'support', name: 'Najlepszy support', how: 'Najwyższa średnia punktów fantasy', item: { name: 'Kufel pamiątkowy', pic: 'kufel', note: 'Pół litra' } },
    { rule: 'draw', name: 'Dla widza', how: 'Losowanie na streamie po finale', item: { name: 'Puzzle pamiątkowe', pic: 'puzzle', note: '1500 elementów' } },
  ],
};
