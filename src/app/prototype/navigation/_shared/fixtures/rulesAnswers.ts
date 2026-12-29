// FIXTURE: what "Zapytaj o regulamin" answers in the prototype (the live one asks an AI). Each answer
// is written from the tournament's own rules and names them by number; `words` are the word stems
// (without Polish marks) that lead to it. Anything else is looked up by its rarer words, and what
// the rules do not say gets no invented answer.

import type { TournamentSlug } from '../types';

export interface Canned { ask: string; words: string[]; text: string; rules: string[] }
/** Questions a signed-in visitor may ask in a day. */
export const QUESTIONS_A_DAY = 10;

const LATE = ['spozn', 'poznie', 'czekac'];
const STANDIN = ['standin', 'stand', 'rezerw', 'zastep'];
const PAUSE = ['pauz', 'rozlacz', 'remake', 'internet'];
const TIE = ['remis', 'rowny', 'rowna', 'rownej', 'buchhol', 'neustad', 'bilans'];
const COACH = ['trener', 'coach'];
const STREAM = ['stream', 'transmi', 'twitch'];

export const ANSWERS: Partial<Record<TournamentSlug, Canned[]>> = {
  'pdl-s2': [
    { ask: 'Ile możemy się spóźnić na mecz?', words: LATE, text: 'Do 15 minut bez konsekwencji. Potem drużyna przegrywa grę, a po 30 minutach całą serię. Możecie umówić się z rywalem na dłuższe opóźnienie, a jeśli się nie dogadacie, zgłoście spóźnienie administracji.', rules: ['4.1', '4.2'] },
    { ask: 'Kto zgadza się na stand-ina?', words: STANDIN, text: 'Kapitan drużyny przeciwnej. Jeśli odmówi, możecie odwołać się do administracji, która sprawdzi, czy MMR stand-ina nie przekracza rankingu zastępowanego gracza, i weźmie pod uwagę jego reputację.', rules: ['7.2', '7.3', '7.3.1'] },
    { ask: 'Co, jeśli gracza rozłączy w trakcie gry?', words: PAUSE, text: 'Możecie zapauzować grę, w sumie na 10 minut na drużynę. Jeśli nie padło jeszcze first blood, nie minęła 5. minuta, a gracz nie może wrócić, macie prawo zażądać remake’u z tym samym draftem.', rules: ['11.1', '11.2', '11.4'] },
    { ask: 'Kto awansuje na finały LAN?', words: ['lan', 'awans', 'final', 'kwalif'], text: 'Cztery drużyny: dwie najlepsze z Wagi Ciężkiej i dwie najlepsze z Finału kwalifikacji. Gdy któraś nie może przyjechać, jej miejsce zajmuje drużyna z 5., a potem z 6. miejsca.', rules: ['2.3.3', '6.9'] },
    { ask: 'Co decyduje przy równym bilansie?', words: TIE, text: 'Na granicy awansu do Finału kwalifikacji gracie dogrywkę w Bo1. Drużyny ustawia Buchholz, a przy równym wyniku MMR. O miejsca 7 i dalsze drużyny z tym samym bilansem grają dodatkowe mecze Bo3.', rules: ['2.7.2', '2.7.3'] },
    { ask: 'Czy możemy mieć trenera?', words: COACH, text: 'Tak, ale tylko w czasie draftu. Trener nie może być w poczekalni, a kapitan zgłasza go najpóźniej 24 godziny przed meczem.', rules: ['8.1', '8.2'] },
    { ask: 'Czy możemy streamować swoje mecze?', words: STREAM, text: 'Tak, na platformach publicznych i na własną odpowiedzialność. Administracja może transmitować wybrane mecze na oficjalnych kanałach.', rules: ['15.4', '15.5'] },
  ],
  wiosenna: [
    { ask: 'Ile możemy się spóźnić na mecz?', words: LATE, text: 'Do 15 minut bez konsekwencji. Potem drużyna przegrywa grę, a po 30 minutach całą serię. Możecie umówić się z rywalem na dłuższe opóźnienie.', rules: ['13.1', '13.2'] },
    { ask: 'Kto ustala termin meczu?', words: ['termin', 'umowic', 'umawia', 'kiedy', 'przeloz'], text: 'Kapitanowie umawiają się sami, w zakładce Moja drużyna, najpóźniej na ostateczny termin danej rundy. Jeśli się nie dogadacie, termin wyznaczy administracja.', rules: ['8.1', '8.2', '9.1'] },
    { ask: 'Kto zgadza się na stand-ina?', words: STANDIN, text: 'Kapitan drużyny przeciwnej. Jeśli odmówi, możecie odwołać się do administracji. Liczba stand-inów w meczu nie jest ograniczona, ale MMR składu nie powinien przekraczać limitu.', rules: ['7.2', '7.3', '7.4'] },
    { ask: 'Co decyduje przy równej liczbie punktów?', words: TIE, text: 'Kolejno: wynik bezpośredniego starcia, punktacja Neustadtl, niższy MMR drużyny i odległość miejsca zamieszkania kapitana.', rules: ['3.5'] },
    { ask: 'Czy możemy mieć trenera?', words: COACH, text: 'Nie, ani podczas meczu, ani podczas draftu.', rules: ['5.8'] },
    { ask: 'Czy możemy streamować swoje mecze?', words: STREAM, text: 'Tak, na platformach publicznych i na własną odpowiedzialność.', rules: ['17.4'] },
  ],
  pdl: [
    { ask: 'Ile możemy się spóźnić na mecz?', words: LATE, text: 'Do 15 minut bez konsekwencji. Potem drużyna przegrywa grę, a po 30 minutach całą serię. Możecie umówić się z rywalem na dłuższe opóźnienie.', rules: ['4.1', '4.2'] },
    { ask: 'Kto zgadza się na stand-ina?', words: STANDIN, text: 'Kapitan drużyny przeciwnej. Jeśli odmówi, możecie odwołać się do administracji. W meczu może zagrać jeden stand-in.', rules: ['7.2', '7.3', '7.3.4'] },
    { ask: 'Co decyduje przy równej liczbie punktów?', words: TIE, text: 'Najpierw wynik bezpośredniego meczu, potem punktacja Neustadtl.', rules: ['2.7'] },
    { ask: 'Kiedy możemy zmienić gracza?', words: ['transfer', 'zmian', 'zmieni', 'wymien'], text: 'Między rundami, po meczach barażowych, najwyżej dwóch zawodników na rundę.', rules: ['9.1', '9.2'] },
    { ask: 'Czy możemy mieć trenera?', words: COACH, text: 'Tak, ale tylko w czasie draftu. Kapitan zgłasza go najpóźniej 24 godziny przed meczem.', rules: ['8.1', '8.2'] },
  ],
};
