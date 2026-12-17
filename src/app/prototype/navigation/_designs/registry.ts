// The designs (and the bare v0): what the index page shows. The code of each is loaded apart
// (load.tsx), and its picture is a static import from its own folder.

import tytulPicture from './v2-tytul/picture.webp';
import minimapaPicture from './v5-minimapa/picture.webp';
import draftPicture from './v8-draft/picture.webp';
import type { StaticImageData } from 'next/image';
import kolumny from './v3-kolumny/picture.webp';
import transmisja from './v6-transmisja/picture.webp';
import wydaniePicture from './v1-wydanie/picture.webp';
import hudPicture from './v4-hud/picture.webp';
import powtorkaPicture from './v7-powtorka/picture.webp';
import klasykaPicture from './v9-klasyka/picture.webp';
import klasykaZBokuPicture from './v10-klasyka-z-boku/picture.webp';

export interface DesignInfo {
  v: number;
  name: string;
  kind: 'classic' | 'creative';
  /** One sentence, in Polish. */
  sentence: string;
  picture?: StaticImageData;
}

export const DESIGNS: DesignInfo[] = [
  { v: 9, name: 'Klasyka', kind: 'classic', sentence: 'Stałe miejsca w jednym pasku, pod nimi rząd z ich własnej treści, a jeden mały element zawsze wie, co dzieje się teraz.', picture: klasykaPicture },
  { v: 10, name: 'Klasyka z boku', kind: 'classic', sentence: 'Te same strony co Klasyka, a nawigacja w kolumnie po lewej: miejsca z ikonami i pod bieżącym jego rundy, drużyny albo kategorie.', picture: klasykaZBokuPicture },
  { v: 1, name: 'Wydanie', kind: 'classic', sentence: 'Start jak pierwsza strona gazety sportowej: najważniejsze historie dnia są największe, a każda rozrasta się w swoją stronę.', picture: wydaniePicture },
  { v: 2, name: 'Tytuł', kind: 'classic', sentence: 'Tytuł jest menu: wybrane słowo wędruje z listy na górę strony, a kliknięte znów rozwija resztę.', picture: tytulPicture },
  { v: 3, name: 'Kolumny', kind: 'classic', sentence: 'Nic się nie zamyka: każde miejsce otwiera się obok poprzedniego, starsze zwijają się w grzbiety.', picture: kolumny },
  { v: 4, name: 'HUD', kind: 'creative', sentence: 'Interfejs Doty: zaznaczasz turniej, drużynę, gracza albo mecz, a jego umiejętności na Q W E R prowadzą dalej; statystyki to sklep.', picture: hudPicture },
  { v: 5, name: 'Minimapa', kind: 'creative', sentence: 'Turniej jako mapa Doty: linie to terminarz, tabele i drużyny, rzeka to mecze dnia, a minimapa w rogu prowadzi wszędzie.', picture: minimapaPicture },
  { v: 6, name: 'Transmisja', kind: 'creative', sentence: 'Turniej zawsze na antenie: reżyser sam puszcza sceny, belka nazywa każde miejsce, a ramówka trzyma wszystkie.', picture: transmisja },
  { v: 7, name: 'Powtórka', kind: 'creative', sentence: 'Sezon jako powtórka: przeciągasz pasek czasu, a cała strona pokazuje turniej w tamtej chwili.', picture: powtorkaPicture },
  { v: 8, name: 'Draft', kind: 'creative', sentence: 'Ekran wyboru jak w Docie: wybierz drużynę, potem rywala, a widoki pokazują ich mecz, historię i przygotowanie.', picture: draftPicture },
];
