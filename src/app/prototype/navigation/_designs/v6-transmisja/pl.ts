// Transmisja's own text. Names of places come from the shared messages (places.*).

export const pl = {
  onAir: 'Na żywo',
  here: 'Na antenie',
  programme: 'Program',
  order: 'Ramówka',
  back: 'Wróć do programu',
  pause: 'Zatrzymaj program',
  studio: 'Studio',
  control: 'Reżyserka',
  blocks: { show: 'Program', games: 'Rozgrywki', teams: 'Drużyny', stats: 'Statystyki', studio: 'Studio' },
  scenes: {
    hero: 'Na antenie', next: 'Następny mecz', live: 'Na żywo', results: 'Wyniki', table: 'Tabela', record: 'Rekord', team: 'W centrum uwagi', player: 'Gracz w formie',
    countdown: 'Zapisy', signed: 'Zapisane drużyny', prizes: 'Nagrody', champion: 'Zwycięzca', bracket: 'Drabinka', mvp: 'Najlepszy gracz',
  },
  lines: {
    teams: '{n, plural, one {# drużyna} few {# drużyny} many {# drużyn} other {# drużyny}}',
    signed: '{n, plural, one {# drużyna zapisana} few {# drużyny zapisane} many {# drużyn zapisanych} other {# drużyny zapisanej}}',
    leads: 'Prowadzi {team}, {points} pkt', round: 'Runda {n} z {all}', closes: 'Do {date}, {time}', pages: '23 strony', today: 'dziś {time}', tomorrow: 'jutro {time}', day: '{day} {date}, {time}',
    record: '{player}, {hero}', played: '{w}–{l} w seriach', score: '{score} pkt na grę', bo: 'Bo{n}',
  },
  vs: 'vs',
  filter: 'Szukaj w ramówce',
  nothing: 'Nic takiego nie ma w ramówce',
  closeUp: { roster: 'Skład', matches: 'Mecze', style: 'Styl gry', games: 'Gry', heroes: 'Bohaterowie', history: 'Historia gier' },
  signIn: 'Zaloguj się',
  myTeam: 'Moja drużyna',
  bell: '{n, plural, =0 {Powiadomienia} one {# nowe powiadomienie} few {# nowe powiadomienia} other {# nowych powiadomień}}',
  ticker: 'Pasek wyników',
  keys: { order: 'Ramówka', prev: 'Poprzednia scena', next: 'Następna scena', play: 'Program: graj lub zatrzymaj', up: 'Wróć do sceny wyżej', cut: 'Scena {n}' },
};
