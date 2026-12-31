'use client';

// Design round 10 (WP-98): the two new versions of every stats page, and the ten quick games.

import dynamic from 'next/dynamic';
import type React from 'react';

type Module = Record<string, React.ComponentType>;
const Wait = () => <div className="ov" />;
const from = (load: () => Promise<unknown>) => (name: string) => dynamic(() => load().then((m) => (m as Module)[name]), { ssr: false, loading: Wait });
const o = from(() => import('./overviewPages'));
const r = from(() => import('./recordPages'));
const p = from(() => import('./playerPages'));
const t = from(() => import('./teamPages'));
const h = from(() => import('./heroPages'));
const g = from(() => import('./games/guess'));
const a = from(() => import('./games/words'));
const b = from(() => import('./games/arcade'));

/** Per page: the names of versions 2 and 3, and their pages. Version 1 is the page as it is today. */
export const VERSIONS: Record<string, readonly [string, React.ComponentType][]> = {
  rankingi: [['Scena', o('RankingiScena')], ['Kolumny', o('RankingiKolumny')]],
  liderzy: [['Podium', o('LiderzyPodium')], ['Tablica', o('LiderzyTablica')]],
  'druzyna-tygodnia': [['Pasy', o('DruzynaPasy')], ['Piątka', o('DruzynaPiatka')]],
  osiagniecia: [['Gablota', o('OsiagnieciaGablota')], ['Kolekcjonerzy', o('OsiagnieciaKolekcjonerzy')]],
  rekordy: [['Galeria', r('RekordyGaleria')], ['Pościg', r('RekordyPoscig')]],
  kronika: [['Schody', r('KronikaSchody')], ['Oś czasu', r('KronikaOs')]],
  historie: [['Scena', r('HistorieScena')], ['Gazeta', r('HistorieGazeta')]],
  laboratorium: [['Mapa', r('LaboratoriumMapa')], ['Dwie drabiny', r('LaboratoriumDrabiny')]],
  dossier: [['Plakat', p('DossierPlakat')], ['Sezon', p('DossierSezon')]],
  gielda: [['Notowania', p('GieldaNotowania')], ['Mapa rynku', p('GieldaMapa')]],
  tiery: [['Półki', p('TieryPolki')], ['Mapa', p('TieryMapa')]],
  blizniacy: [['Lustro', p('BlizniacyLustro')], ['Mapa stylu', p('BlizniacyMapa')]],
  wyscig: [['Tor', p('WyscigTor')], ['Miejsca', p('WyscigMiejsca')]],
  elo: [['Linie', t('EloLinie')], ['Drabina', t('EloDrabina')]],
  odciski: [['Koło', t('OdciskiKolo')], ['Tabela', t('OdciskiTabela')]],
  kolekcja: [['Album', t('KolekcjaAlbum')], ['Wyścig', t('KolekcjaWyscig')]],
  bohaterowie: [['Ściana', h('BohaterowieSciana')], ['Ranking', h('BohaterowieRanking')]],
  draft: [['Kroki', h('DraftKroki')], ['Kolejność', h('DraftKolejnosc')]],
  meta: [['Scena', h('MetaScena')], ['Fale', h('MetaFale')]],
  konstelacja: [['Towarzystwo', h('KonstelacjaBohater')], ['Siatka', h('KonstelacjaSiatka')]],
  dotadle: [['Arena', g('DotadleArena')], ['Detektyw', g('DotadleDetektyw')]],
  'kto-to': [['Cztery postacie', g('KtoToPostacie')], ['Na czas', g('KtoToNaCzas')]],
  'wyzej-nizej': [['Pojedynek', g('WyzejPojedynek')], ['Łańcuch', g('WyzejLancuch')]],
};

export const GAME_VIEWS: Record<string, React.ComponentType> = {
  gry: a('AllGames'), pary: b('Pary'), polaczenia: a('Polaczenia'), slowko: a('Slowko'), zblizenie: a('Zblizenie'), kolejnosc: a('Kolejnosc'),
  krata: a('Krata'), 'kto-wygral': a('KtoWygral'), awans: b('Awans'), miny: b('Miny'), 'last-hit': b('LastHit'),
};
